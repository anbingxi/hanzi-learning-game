// iOS 语音桥：系统 AVSpeechSynthesizer（TTS）+ SFSpeechRecognizer（识别），中文开箱即用
// 接入（Mac 上一次性）：
// 1. 本文件加入 Xcode 工程（拖进 native/engine/ios 组，或 CMakeLists 加源文件）
// 2. Info.plist 加两条：
//    NSMicrophoneUsageDescription = 跟读练习需要使用麦克风
//    NSSpeechRecognitionUsageDescription = 用于识别孩子的跟读发音
// TS 侧经 native.reflection.callStaticMethod("SpeechBridge", ...) 调用，
// 识别结果经 JsbBridge sendToScript("asrResult", json) 回传。

#import <Foundation/Foundation.h>
#import <AVFoundation/AVFoundation.h>
#import <Speech/Speech.h>
#import "platform/apple/JsbBridge.h"

@interface SpeechBridge : NSObject
+ (void)speak:(NSString *)text rate:(float)rate;
+ (void)startListen;
+ (void)stopListen;
+ (BOOL)ttsAvailable;
+ (BOOL)asrAvailable;
+ (void)setEngine:(NSString *)engine; // iOS 只有 system，一致接口留空实现
+ (NSString *)getStatus;
@end

@implementation SpeechBridge

static AVSpeechSynthesizer *synth = nil;
static SFSpeechRecognizer *recognizer = nil;
static SFSpeechAudioBufferRecognitionRequest *request = nil;
static SFSpeechRecognitionTask *task = nil;
static AVAudioEngine *audioEngine = nil;
static BOOL listening = NO;

+ (void)emitResult:(NSArray<NSString *> *)results {
    NSArray *arr = results ?: @[];
    NSData *data = [NSJSONSerialization dataWithJSONObject:arr options:0 error:nil];
    NSString *json = [[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding];
    dispatch_async(dispatch_get_main_queue(), ^{
        [[JsbBridge sharedInstance] sendToScript:@"asrResult" arg1:json];
    });
}

+ (void)speak:(NSString *)text rate:(float)rate {
    dispatch_async(dispatch_get_main_queue(), ^{
        if (!synth) synth = [[AVSpeechSynthesizer alloc] init];
        if (synth.isSpeaking) [synth stopSpeakingAtBoundary:AVSpeechBoundaryImmediate];
        AVSpeechUtterance *u = [AVSpeechUtterance speechUtteranceWithString:text];
        u.voice = [AVSpeechSynthesisVoice voiceWithLanguage:@"zh-CN"];
        // AVSpeechUtteranceDefaultSpeechRate≈0.5；入参 rate 0.75 表示慢速
        u.rate = AVSpeechUtteranceDefaultSpeechRate * rate;
        [synth speakUtterance:u];
    });
}

+ (BOOL)ttsAvailable {
    return [AVSpeechSynthesisVoice voiceWithLanguage:@"zh-CN"] != nil;
}

+ (BOOL)asrAvailable {
    if (!recognizer) recognizer = [[SFSpeechRecognizer alloc] initWithLocale:[NSLocale localeWithLocaleIdentifier:@"zh_CN"]];
    return recognizer != nil;
}

+ (void)setEngine:(NSString *)engine { /* iOS 仅系统引擎 */ }

+ (NSString *)getStatus {
    NSDictionary *d = @{
        @"engine": @"system",
        @"sysTts": @([self ttsAvailable]),
        @"sysAsr": @([self asrAvailable]),
        @"embTts": @NO,
        @"embAsr": @NO
    };
    NSData *data = [NSJSONSerialization dataWithJSONObject:d options:0 error:nil];
    return [[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding];
}

+ (void)startListen {
    dispatch_async(dispatch_get_main_queue(), ^{
        if (listening) return;
        [SFSpeechRecognizer requestAuthorization:^(SFSpeechRecognizerAuthorizationStatus status) {
            if (status != SFSpeechRecognizerAuthorizationStatusAuthorized) { [self emitResult:nil]; return; }
            [[AVAudioSession sharedInstance] requestRecordPermission:^(BOOL granted) {
                if (!granted) { [self emitResult:nil]; return; }
                dispatch_async(dispatch_get_main_queue(), ^{ [self doListen]; });
            }];
        }];
    });
}

+ (void)doListen {
    NSError *err = nil;
    if (![self asrAvailable]) { [self emitResult:nil]; return; }
    AVAudioSession *session = [AVAudioSession sharedInstance];
    [session setCategory:AVAudioSessionCategoryPlayAndRecord
             withOptions:AVAudioSessionCategoryOptionDefaultToSpeaker | AVAudioSessionCategoryOptionDuckOthers
                   error:&err];
    [session setActive:YES withOptions:AVAudioSessionSetActiveOptionNotifyOthersOnDeactivation error:&err];

    if (!audioEngine) audioEngine = [[AVAudioEngine alloc] init];
    request = [[SFSpeechAudioBufferRecognitionRequest alloc] init];
    request.shouldReportPartialResults = YES;

    AVAudioInputNode *input = audioEngine.inputNode;
    AVAudioFormat *fmt = [input outputFormatForBus:0];
    [input removeTapOnBus:0];
    [input installTapOnBus:0 bufferSize:1024 format:fmt block:^(AVAudioPCMBuffer *buf, AVAudioTime *when) {
        [request appendAudioPCMBuffer:buf];
    }];
    [audioEngine prepare];
    if (![audioEngine startAndReturnError:&err]) { [self emitResult:nil]; return; }
    listening = YES;

    __block NSString *finalText = @"";
    task = [recognizer recognitionTaskWithRequest:request resultHandler:^(SFSpeechRecognitionResult *result, NSError *error) {
        if (result) finalText = result.bestTranscription.formattedString;
        if (error || (result && result.isFinal)) {
            [self teardownListen];
            [self emitResult:finalText.length ? @[finalText] : nil];
        }
    }];
    // 6 秒安全上限
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(6.0 * NSEC_PER_SEC)), dispatch_get_main_queue(), ^{
        if (listening) [self stopListen];
    });
}

+ (void)teardownListen {
    listening = NO;
    [audioEngine stop];
    [audioEngine.inputNode removeTapOnBus:0];
    request = nil;
    task = nil;
}

+ (void)stopListen {
    dispatch_async(dispatch_get_main_queue(), ^{
        if (!listening) return;
        [request endAudio]; // 触发 resultHandler isFinal 回调
    });
}

@end
