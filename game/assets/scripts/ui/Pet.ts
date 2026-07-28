import { Node, Graphics, Color, tween, Vec3, Sprite, SpriteFrame, resources, UITransform } from 'cc';
import { mkNode, mkLabel, C } from './UI';

// 熊猫「团团」：Graphics 占位画法，美术出图后替换为 Sprite
const INK = new Color(40, 40, 45);
const WHITE = new Color(250, 250, 250);
const PINK = new Color(255, 170, 170);

export function mkPet(parent: Node, scale: number, x = 0, y = 0): Node {
    const n = mkNode('pet', parent, 200, 200, x, y);
    n.setScale(scale, scale, 1);
    // 有美术图则贴图替换矢量占位
    resources.load('textures/tuantuan/spriteFrame', SpriteFrame, (err, sf) => {
        if (err || !n.isValid) return;
        const gfx = n.getComponent(Graphics);
        if (gfx) gfx.clear();
        const img = mkNode('pet-img', n, 240, 240);
        const sp = img.addComponent(Sprite);
        sp.sizeMode = Sprite.SizeMode.CUSTOM;
        sp.spriteFrame = sf as SpriteFrame;
        img.getComponent(UITransform)!.setContentSize(240, 240);
    });
    const g = n.addComponent(Graphics);
    // 耳朵
    g.fillColor = INK;
    g.circle(-62, 72, 30); g.circle(62, 72, 30); g.fill();
    // 头
    g.fillColor = WHITE;
    g.circle(0, 0, 95); g.fill();
    // 眼斑
    g.fillColor = INK;
    g.ellipse(-38, 18, 26, 32); g.ellipse(38, 18, 26, 32); g.fill();
    // 眼珠
    g.fillColor = WHITE;
    g.circle(-34, 22, 10); g.circle(42, 22, 10); g.fill();
    g.fillColor = INK;
    g.circle(-32, 22, 5); g.circle(40, 22, 5); g.fill();
    // 鼻子嘴
    g.fillColor = INK;
    g.ellipse(0, -18, 12, 8); g.fill();
    // 腮红
    g.fillColor = PINK;
    g.circle(-62, -14, 12); g.circle(62, -14, 12); g.fill();
    return n;
}

export function petCheer(pet: Node) {
    tween(pet)
        .by(0.15, { position: new Vec3(0, 40, 0) })
        .by(0.15, { position: new Vec3(0, -40, 0) })
        .by(0.12, { position: new Vec3(0, 25, 0) })
        .by(0.12, { position: new Vec3(0, -25, 0) })
        .start();
}

export function petWiggle(pet: Node) {
    tween(pet)
        .to(0.08, { angle: 8 })
        .to(0.16, { angle: -8 })
        .to(0.08, { angle: 0 })
        .start();
}
