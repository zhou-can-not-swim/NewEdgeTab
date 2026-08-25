# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
"# NewEdgeTab" 

## 无痕模式

新建标签页右上角的「无痕模式」开关控制收藏夹链接和搜索结果的打开方式：

- 开启：点击收藏夹链接/搜索会用无痕（InPrivate）打开——首次会新开无痕窗口，之后在无痕窗口内继续点击则直接在当前窗口开新标签（复用会话缓存，更快）
- 关闭：普通新标签页打开

> 注意：首次使用需在浏览器扩展管理页（`edge://extensions` 或 `chrome://extensions`）找到本扩展，开启「允许在 InPrivate 中运行」（Chrome 为「在无痕模式下启用」），否则无痕开关不生效，链接会按普通窗口打开。开启开关时页面也会弹出对应提示。
