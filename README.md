# SteamShelf - Steam 批量出售助手

在自己的 [Steam 社区库存](https://steamcommunity.com/my/inventory/) 里挑选物品，查看最低卖单，再把数量和目标价填入 Steam 的批量出售表单。**创建挂单和手机确认始终由你完成。**

[下载 SteamShelf 0.2.16 ZIP](https://github.com/zsbnt571/SteamShelf/raw/refs/heads/main/dist/SteamShelf-0.2.16.zip) · [发布记录](https://github.com/zsbnt571/SteamShelf/releases) · [使用说明](SteamShelf/使用说明.txt) · [隐私说明](PRIVACY.md) · [报告问题](https://github.com/zsbnt571/SteamShelf/issues)

![在库存页按类型选择物品并查看每件目标价，示例使用模拟库存](store/inventory.png)

## 安装

1. [下载安装包](https://github.com/zsbnt571/SteamShelf/raw/refs/heads/main/dist/SteamShelf-0.2.16.zip)，解压到一个准备长期保留的文件夹。若装过旧版，请先停用旧版。
2. 在 Chrome 111 或更高版本打开 `chrome://extensions/`，打开「开发者模式」，点「加载已解压的扩展程序」，选择含有 `manifest.json` 的目录。若下载的是整个仓库，请选其中的 `SteamShelf/` 子目录。
3. 在 Chrome 登录 Steam 社区，刷新自己的库存页。工具栏会出现在库存上方，点击扩展图标或按 `Alt+Shift+S` 可重新显示。

无需安装 Steam 客户端、SteamDB 扩展或配置 API 密钥。以开发者模式加载时，Chrome 仍需使用解压目录。删除目录前请先在扩展管理页移除对应版本。

## 三步核对

1. **选择物品。** 在类型菜单选择普通卡、闪卡、表情或背景等。支持 Steam 标记为可出售、可批量处理的同类物品。按类型选取可跨页，默认最多 50 件，可改为 25 或 12 件。43 款、50 件表示有 7 件重复。可勾选「每款留一件」。
2. **查看价格。** 同款合并查价，默认从当前钱包币种的最低卖单减一个最小单位。例如最低卖单 5.84 元、最高求购 5.01 元时，目标买方支付价为 5.83 元。手续费会影响卖家到手金额。若减价后遇到不支持的手续费档位，会向下寻找最近可用价，低于你设置的挂牌底价则跳过。也可跟随最低卖单、设固定价，或在明细中逐款改价。
3. **在 Steam 核对并提交。** 保留库存页，点「去核对」。从最后一次查价结束起满 1 秒打开出售页。核对每行数量、买方支付及到手金额，再决定是否提交。受理后按 Steam 提示确认，回库存手动选下一批。

![查看同款数量、最低卖单及买方支付价，示例使用模拟行情](store/prices.png)

## 出现错误时

- **缺少报价**　展开「明细」，点「仅看待处理」。没有卖单、币种不匹配或不满足底价时，请先检查原因。钱包决定货币和价格步长，扩展不换汇。
- **通信失败**　若出售页在提交前出现通信错误且没有加载表单，扩展最多两次自动重试打开表单。若仍失败，可拆小重试。50 件是扩展的选择上限，Steam 接受的款数、件数可能不同。
- **价格过期或数量不符**　检查最新报价和 Steam 库存。页面没有显示核价结果时，请勿按默认价格提交。提交结果不明确时，先查看在售记录、市场历史和手机确认，避免重复操作。扩展不会自动重试提交。

## 风险和隐私

这是独立的第三方扩展，与 Valve 无隶属关系。Steam 对自动化交互有限制，使用第三方市场工具可能导致账户受限。使用前请阅读 [Steam 订户协议第 4 节](https://store.steampowered.com/subscriber_agreement/#4)。报价是查询时的快照，可能在核对过程中变化。请根据实际页面自行判断。

扩展通过当前登录的 Steam 社区页面读取库存、查询行情和准备表单。开发者不运营数据收集服务器。详见[隐私说明](PRIVACY.md)。反馈问题请遮挡账号、余额、确认信息和完整页面网址。

## 从源码运行

直接加载 `SteamShelf/` 即可，无需构建或安装依赖。使用 Node.js 20 或更新版本运行离线测试，在 PowerShell 中打包。

```powershell
node --test tests/pricing.test.cjs
./scripts/package.ps1
```

打包脚本仅收录扩展运行文件、图标、说明及许可证，将 ZIP 写入仓库根目录。商店文案和示例图在 [store/](store/)。测试覆盖卖单与求购区分、手续费档位、币种、重复件计数和 50 件上限。测试不发起交易。

## 许可证

Copyright © 2026 SteamShelf contributors. [GPL-3.0-only](LICENSE)。分发修改版时请遵守 GPL 第 3 版的授权和对应源码提供要求。

