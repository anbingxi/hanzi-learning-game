package com.hanzi;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.media.AudioFormat;
import android.media.AudioManager;
import android.media.AudioRecord;
import android.media.AudioTrack;
import android.media.MediaRecorder;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.util.Log;

import com.cocos.lib.CocosHelper;
import com.cocos.lib.CocosJavascriptJavaBridge;

import com.k2fsa.sherpa.onnx.FeatureConfig;
import com.k2fsa.sherpa.onnx.GeneratedAudio;
import com.k2fsa.sherpa.onnx.OfflineTts;
import com.k2fsa.sherpa.onnx.OfflineTtsConfig;
import com.k2fsa.sherpa.onnx.OfflineTtsModelConfig;
import com.k2fsa.sherpa.onnx.OfflineTtsVitsModelConfig;
import com.k2fsa.sherpa.onnx.OnlineModelConfig;
import com.k2fsa.sherpa.onnx.OnlineRecognizer;
import com.k2fsa.sherpa.onnx.OnlineRecognizerConfig;
import com.k2fsa.sherpa.onnx.OnlineStream;
import com.k2fsa.sherpa.onnx.OnlineZipformer2CtcModelConfig;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * 双引擎语音桥：embedded = 内嵌 sherpa-onnx（默认，离线），system = 系统 TTS/识别。
 * 构建接入见 tools/patch-native.ps1（复制本文件、AAR、sherpa-assets，改 gradle）。
 */
public class SpeechBridge {
    private static final String TAG = "SpeechBridge";
    private static Activity activity;
    private static volatile String engine = "embedded";

    // ---- 系统引擎 ----
    private static TextToSpeech sysTts;
    private static volatile boolean sysTtsReady = false;
    private static SpeechRecognizer sysRecognizer;

    // ---- 内嵌引擎 ----
    private static OfflineTts embTts;
    private static OnlineRecognizer embAsr;
    private static volatile boolean embTtsReady = false;
    private static volatile boolean embAsrReady = false;
    private static final int TTS_SPEAKER_ID = 10;
    private static final ExecutorService ttsExec = Executors.newSingleThreadExecutor();
    private static final ExecutorService asrExec = Executors.newSingleThreadExecutor();
    private static AudioTrack playingTrack;
    private static final AtomicBoolean listening = new AtomicBoolean(false);

    public static void init(Activity act) {
        activity = act;
        // 系统 TTS 探测
        sysTts = new TextToSpeech(act.getApplicationContext(), status -> {
            if (status == TextToSpeech.SUCCESS) {
                int r = sysTts.setLanguage(Locale.SIMPLIFIED_CHINESE);
                sysTtsReady = r != TextToSpeech.LANG_MISSING_DATA && r != TextToSpeech.LANG_NOT_SUPPORTED;
            }
        });
        // 内嵌引擎异步加载（首次约 1-3s）
        ttsExec.submit(() -> {
            try {
                OfflineTtsVitsModelConfig vits = new OfflineTtsVitsModelConfig();
                vits.setModel("sherpa/tts/model.onnx");
                vits.setLexicon("sherpa/tts/lexicon.txt");
                vits.setTokens("sherpa/tts/tokens.txt");
                OfflineTtsModelConfig mc = new OfflineTtsModelConfig();
                mc.setVits(vits);
                mc.setNumThreads(2);
                OfflineTtsConfig cfg = new OfflineTtsConfig();
                cfg.setModel(mc);
                cfg.setRuleFsts("sherpa/tts/phone.fst,sherpa/tts/date.fst,sherpa/tts/number.fst,sherpa/tts/new_heteronym.fst");
                embTts = new OfflineTts(activity.getAssets(), cfg);
                embTtsReady = true;
                Log.i(TAG, "embedded TTS ready, sampleRate=" + embTts.sampleRate());
            } catch (Throwable e) {
                Log.e(TAG, "embedded TTS init failed", e);
            }
        });
        asrExec.submit(() -> {
            try {
                OnlineZipformer2CtcModelConfig ctc = new OnlineZipformer2CtcModelConfig("sherpa/asr/model.int8.onnx");
                OnlineModelConfig omc = new OnlineModelConfig();
                omc.setZipformer2Ctc(ctc);
                omc.setTokens("sherpa/asr/tokens.txt");
                omc.setNumThreads(2);
                OnlineRecognizerConfig cfg = new OnlineRecognizerConfig();
                cfg.setModelConfig(omc);
                cfg.setFeatConfig(new FeatureConfig(16000, 80, 0.0f));
                cfg.setEnableEndpoint(true);
                embAsr = new OnlineRecognizer(activity.getAssets(), cfg);
                embAsrReady = true;
                Log.i(TAG, "embedded ASR ready");
            } catch (Throwable e) {
                Log.e(TAG, "embedded ASR init failed", e);
            }
        });
    }

    // ---- 状态与切换 ----
    public static void setEngine(String e) {
        engine = "system".equals(e) ? "system" : "embedded";
    }

    public static String getStatus() {
        JSONObject o = new JSONObject();
        try {
            o.put("engine", engine);
            o.put("sysTts", sysTtsReady);
            o.put("sysAsr", activity != null && SpeechRecognizer.isRecognitionAvailable(activity));
            o.put("embTts", embTtsReady);
            o.put("embAsr", embAsrReady);
        } catch (Exception ignored) { }
        return o.toString();
    }

    public static boolean ttsAvailable() {
        return "system".equals(engine) ? sysTtsReady : true; // 内嵌加载中也先返回 true，speak 内部兜底
    }

    public static boolean asrAvailable() {
        if ("system".equals(engine)) {
            return activity != null && SpeechRecognizer.isRecognitionAvailable(activity);
        }
        return true;
    }

    // ---- TTS ----
    public static void speak(String text, float rate) {
        if ("system".equals(engine)) {
            if (!sysTtsReady) return;
            sysTts.setSpeechRate(rate);
            sysTts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "hanzi");
            return;
        }
        ttsExec.submit(() -> {
            if (!embTtsReady) return;
            try {
                stopPlaying();
                GeneratedAudio audio = embTts.generate(text, TTS_SPEAKER_ID, rate); // speed: <1 更慢

                playSamples(audio.getSamples(), audio.getSampleRate());
            } catch (Throwable e) {
                Log.e(TAG, "embedded speak failed", e);
            }
        });
    }

    private static synchronized void stopPlaying() {
        if (playingTrack != null) {
            try { playingTrack.stop(); playingTrack.release(); } catch (Exception ignored) { }
            playingTrack = null;
        }
    }

    private static void playSamples(float[] samples, int sampleRate) {
        if (samples == null || samples.length == 0) return;
        short[] pcm = new short[samples.length];
        for (int i = 0; i < samples.length; i++) {
            float v = Math.max(-1f, Math.min(1f, samples[i]));
            pcm[i] = (short) (v * 32767);
        }
        AudioTrack track = new AudioTrack(AudioManager.STREAM_MUSIC, sampleRate,
                AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT,
                pcm.length * 2, AudioTrack.MODE_STATIC);
        if (track.write(pcm, 0, pcm.length) >= 0) {
            synchronized (SpeechBridge.class) { playingTrack = track; }
            track.play();
        } else {
            track.release();
        }
    }

    // ---- ASR ----
    private static void emitResult(ArrayList<String> results) {
        JSONArray arr = new JSONArray();
        if (results != null) {
            for (int i = 0; i < Math.min(5, results.size()); i++) arr.put(results.get(i));
        }
        String json = arr.toString().replace("\\", "\\\\").replace("'", "\\'");
        CocosHelper.runOnGameThread(() ->
                CocosJavascriptJavaBridge.evalString("__onAsrResult('" + json + "')"));
    }

    private static boolean needMicPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
                && activity.checkSelfPermission(Manifest.permission.RECORD_AUDIO)
                != PackageManager.PERMISSION_GRANTED) {
            activity.requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 1001);
            return true;
        }
        return false;
    }

    public static void startListen() {
        if (activity == null) { emitResult(null); return; }
        if ("system".equals(engine)) { startListenSystem(); return; }
        if (!embAsrReady) { emitResult(null); return; }
        activity.runOnUiThread(() -> {
            if (needMicPermission()) { emitResult(null); return; }
            if (!listening.compareAndSet(false, true)) return;
            asrExec.submit(SpeechBridge::listenLoop);
        });
    }

    private static void listenLoop() {
        AudioRecord rec = null;
        OnlineStream stream = null;
        try {
            int minBuf = AudioRecord.getMinBufferSize(16000, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
            rec = new AudioRecord(MediaRecorder.AudioSource.MIC, 16000,
                    AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, Math.max(minBuf, 3200));
            if (rec.getState() != AudioRecord.STATE_INITIALIZED) { emitResult(null); return; }
            stream = embAsr.createStream("");
            rec.startRecording();
            short[] buf = new short[1600]; // 100ms
            float[] fbuf = new float[1600];
            long start = System.currentTimeMillis();
            String text = "";
            while (listening.get() && System.currentTimeMillis() - start < 7000) {
                int n = rec.read(buf, 0, buf.length);
                if (n <= 0) continue;
                for (int i = 0; i < n; i++) fbuf[i] = buf[i] / 32768f;
                float[] chunk = n == fbuf.length ? fbuf : java.util.Arrays.copyOf(fbuf, n);
                stream.acceptWaveform(chunk, 16000);
                while (embAsr.isReady(stream)) embAsr.decode(stream);
                text = embAsr.getResult(stream).getText();
                if (embAsr.isEndpoint(stream)) {
                    if (!text.isEmpty()) break; // 说完了
                    embAsr.reset(stream);      // 静音端点，继续等
                }
            }
            rec.stop();
            ArrayList<String> out = new ArrayList<>();
            if (!text.isEmpty()) out.add(text);
            emitResult(out);
        } catch (Throwable e) {
            Log.e(TAG, "embedded listen failed", e);
            emitResult(null);
        } finally {
            listening.set(false);
            if (rec != null) try { rec.release(); } catch (Exception ignored) { }
            if (stream != null) try { stream.release(); } catch (Exception ignored) { }
        }
    }

    public static void stopListen() {
        if ("system".equals(engine)) {
            if (activity != null && sysRecognizer != null)
                activity.runOnUiThread(() -> sysRecognizer.stopListening());
            return;
        }
        listening.set(false);
    }

    // ---- 系统识别 ----
    private static void startListenSystem() {
        activity.runOnUiThread(() -> {
            if (needMicPermission()) { emitResult(null); return; }
            if (sysRecognizer == null) {
                sysRecognizer = SpeechRecognizer.createSpeechRecognizer(activity);
                sysRecognizer.setRecognitionListener(new RecognitionListener() {
                    @Override public void onResults(Bundle b) {
                        emitResult(b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION));
                    }
                    @Override public void onError(int error) { emitResult(null); }
                    @Override public void onReadyForSpeech(Bundle b) {}
                    @Override public void onBeginningOfSpeech() {}
                    @Override public void onRmsChanged(float rms) {}
                    @Override public void onBufferReceived(byte[] buf) {}
                    @Override public void onEndOfSpeech() {}
                    @Override public void onPartialResults(Bundle b) {}
                    @Override public void onEvent(int type, Bundle b) {}
                });
            }
            Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "zh-CN");
            intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5);
            sysRecognizer.startListening(intent);
        });
    }
}
