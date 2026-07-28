import { Node, UITransform, tween, Vec3, Layers } from 'cc';
import { W, H } from './UI';

interface Entry { name: string; builder: (n: Node) => void; node: Node | null; }

// 栈式界面管理：返回时按 builder 重建（不复用隐藏节点——数据会陈旧，且原生端
// Graphics 在节点 active 切换后会丢几何）
export class ScreenManager {
    private static root: Node;
    private static stack: Entry[] = [];

    static init(root: Node) {
        this.root = root;
        this.stack = [];
    }

    private static create(name: string, builder: (n: Node) => void, slideIn: boolean): Node {
        const n = new Node(name);
        n.layer = Layers.Enum.UI_2D;
        n.addComponent(UITransform).setContentSize(W, H);
        this.root.addChild(n);
        builder(n);
        if (slideIn) {
            n.setPosition(W, 0);
            tween(n).to(0.22, { position: new Vec3(0, 0, 0) }, { easing: 'quadOut' }).start();
        }
        return n;
    }

    private static destroyTopNode() {
        const top = this.stack[this.stack.length - 1];
        if (top && top.node) { top.node.destroy(); top.node = null; }
    }

    static push(name: string, builder: (n: Node) => void) {
        this.destroyTopNode();
        const node = this.create(name, builder, true);
        this.stack.push({ name, builder, node });
    }

    static pop() {
        this.destroyTopNode();
        this.stack.pop();
        const prev = this.stack[this.stack.length - 1];
        if (prev) prev.node = this.create(prev.name, prev.builder, false);
    }

    // 换掉当前界面（认字->闯关->结算 链），返回栈不加深
    static replaceTop(name: string, builder: (n: Node) => void) {
        this.destroyTopNode();
        this.stack.pop();
        this.push(name, builder);
    }

    // 清空回到根界面
    static reset(name: string, builder: (n: Node) => void) {
        this.destroyTopNode();
        this.stack = [];
        this.push(name, builder);
    }
}
