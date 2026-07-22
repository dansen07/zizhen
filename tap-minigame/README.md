# 字阵守卫 · TapTap 小游戏版

本目录是 TapTap 普通小游戏包体工程，网页版本仍保留在仓库根目录。

## 目录结构

```text
tap-minigame/
├── game.js
├── game.json
├── project.config.json
└── js/
    ├── tap-adapter.js
    └── game-core.js
```

## 已完成的适配

- 使用 `tap.createCanvas()` 创建上屏 Canvas。
- 使用 `tap.onTouchStart/Move/End/Cancel()` 映射左右移动和射击。
- 使用 `tap.getFileSystemManager()` 将原有 localStorage 存档写入用户数据目录。
- 启动时调用 `tap.login()`，登录失败时仍允许单机游玩。
- 使用 `tap.onShow()` / `tap.onHide()` 处理生命周期和控制状态。
- 保留原游戏战斗、章节、怪物、Boss、武器和宝箱核心逻辑。
- 新增 Canvas HUD，显示章节、波次、进度、生命、钻石和当前武器。

## 导入与测试

1. 使用 TapTap 小游戏开发/打包工具打开本目录。
2. 在工具中填写开发者中心创建小游戏后获得的 MiniApp ID。
3. 确认项目方向为横屏。
4. 真机扫码测试登录、触摸、存档、Boss 结算和长腿宝箱。
5. 使用 TapTap 打包工具生成平台指定 ZIP，再上传到“商店 → 小游戏管理 → 包体管理”。

## 尚需后台配置

- MiniApp ID 与登录服务。
- 隐私协议及用户信息权限声明。
- 排行榜 ID（如需启用排行榜）。
- Dirichlet/TapADN 广告位（如需广告变现）。
- 小游戏前置备案和商店宣传物料。

## 注意

`js/game-core.js` 是网页版本 `game.js` 的 TapTap 包体副本。网页版本更新后，需要同步这份文件并重新执行兼容补丁。
