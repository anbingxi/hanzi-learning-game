import { Node, UITransform, Label, Color, Graphics, tween, Vec3, HorizontalTextAlignment, VerticalTextAlignment, Overflow, Sprite, SpriteFrame, resources, Layers } from 'cc';

export const W = 720;
export const H = 1280;

export const C = {
    bg: new Color(26, 33, 62),        // 深蓝夜空
    panel: new Color(42, 52, 96),
    card: new Color(255, 251, 235),   // 米白卡片
    primary: new Color(255, 152, 0),  // 橙
    green: new Color(76, 200, 80),
    red: new Color(240, 98, 90),
    blue: new Color(66, 165, 245),
    purple: new Color(171, 71, 188),
    yellow: new Color(255, 213, 79),
    ink: new Color(60, 50, 40),       // 卡片上的深字
    white: new Color(255, 255, 255),
    gray: new Color(150, 150, 160),
};

// 全屏背景：优先加载美术图，缺图时退回纯色+星点
const BG_STARS = [[-300, 560], [-120, 480], [80, 590], [260, 520], [320, 380], [-330, 300], [200, 240], [-80, 350], [330, -520], [-310, -480], [150, -560], [-150, -600]];
export function mkBg(parent: Node): Node {
    const n = mkNode('bg', parent, W, H);
    const g = n.addComponent(Graphics);
    g.fillColor = C.bg;
    g.rect(-W / 2, -H / 2, W, H);
    g.fill();
    g.fillColor = new Color(255, 255, 255, 90);
    for (const [x, y] of BG_STARS) { g.circle(x, y, 4); g.fill(); }
    resources.load('textures/bg-home/spriteFrame', SpriteFrame, (err, sf) => {
        if (err || !n.isValid) return;
        const img = mkNode('bg-img', n, W, H);
        const sp = img.addComponent(Sprite);
        sp.sizeMode = Sprite.SizeMode.CUSTOM;
        sp.spriteFrame = sf as SpriteFrame;
    });
    return n;
}

export function mkNode(name: string, parent: Node, w = 0, h = 0, x = 0, y = 0): Node {
    const n = new Node(name);
    n.layer = Layers.Enum.UI_2D; // 动态节点默认 DEFAULT 层，UI 相机看不见
    const tf = n.addComponent(UITransform);
    tf.setContentSize(w, h);
    n.setPosition(x, y);
    parent.addChild(n);
    return n;
}

export function mkLabel(parent: Node, text: string, size: number, color: Color, x = 0, y = 0, opts?: { bold?: boolean; w?: number; align?: 'left' | 'center' | 'right' }): Label {
    const n = mkNode('label', parent, opts?.w || W, size * 1.6, x, y);
    const l = n.addComponent(Label);
    l.string = text;
    l.fontSize = size;
    l.lineHeight = size * 1.3;
    l.color = color;
    l.isBold = !!opts?.bold;
    l.overflow = Overflow.NONE;
    l.horizontalAlign = opts?.align === 'left' ? HorizontalTextAlignment.LEFT : opts?.align === 'right' ? HorizontalTextAlignment.RIGHT : HorizontalTextAlignment.CENTER;
    l.verticalAlign = VerticalTextAlignment.CENTER;
    return l;
}

export function mkPanel(parent: Node, w: number, h: number, color: Color, radius: number, x = 0, y = 0): Node {
    const n = mkNode('panel', parent, w, h, x, y);
    const g = n.addComponent(Graphics);
    g.fillColor = color;
    g.roundRect(-w / 2, -h / 2, w, h, radius);
    g.fill();
    return n;
}

export function mkCircle(parent: Node, r: number, color: Color, x = 0, y = 0): Node {
    const n = mkNode('circle', parent, r * 2, r * 2, x, y);
    const g = n.addComponent(Graphics);
    g.fillColor = color;
    g.circle(0, 0, r);
    g.fill();
    return n;
}

export function mkButton(parent: Node, w: number, h: number, color: Color, text: string, textSize: number, cb: () => void, x = 0, y = 0, textColor?: Color): Node {
    const n = mkPanel(parent, w, h, color, Math.min(24, h / 2.5), x, y);
    n.name = 'btn:' + text;
    // 底部深色描边感（下移 4px 的阴影层放最底）
    mkLabel(n, text, textSize, textColor || C.white, 0, 0, { bold: true, w: w });
    let busy = false;
    n.on(Node.EventType.TOUCH_END, () => {
        if (busy) return;
        busy = true;
        tween(n)
            .to(0.06, { scale: new Vec3(0.9, 0.9, 1) })
            .to(0.08, { scale: new Vec3(1, 1, 1) })
            .call(() => { busy = false; cb(); })
            .start();
    });
    return n;
}

// 星星行：得几颗亮几颗
export function mkStars(parent: Node, got: number, total: number, size: number, x = 0, y = 0): Node {
    const n = mkNode('stars', parent, size * total * 1.2, size, x, y);
    for (let i = 0; i < total; i++) {
        const sx = (i - (total - 1) / 2) * size * 1.2;
        mkLabel(n, i < got ? '★' : '☆', size, i < got ? C.yellow : C.gray, sx, 0, { bold: true, w: size * 1.5 });
    }
    return n;
}

// 全屏遮罩（拦截点击）
export function mkMask(parent: Node, alpha = 140): Node {
    const n = mkNode('mask', parent, W, H, 0, 0);
    const g = n.addComponent(Graphics);
    g.fillColor = new Color(0, 0, 0, alpha);
    g.rect(-W / 2, -H / 2, W, H);
    g.fill();
    n.on(Node.EventType.TOUCH_END, () => { /* 吞掉点击 */ });
    return n;
}

// 简易飘字动画
export function floatText(parent: Node, text: string, size: number, color: Color, x: number, y: number) {
    const l = mkLabel(parent, text, size, color, x, y, { bold: true });
    tween(l.node)
        .by(0.8, { position: new Vec3(0, 90, 0) })
        .call(() => l.node.destroy())
        .start();
}
