# 原型开发与验收指南

适用于业务原型。按修改点选读，调整现有页面时先定位对应规格，新增原型再查类型与文件结构。

## 定位页面规格

客户端在根目录执行 `npm run docs:pages -- orders`，读取输出目录中的 `prd.md`、`spec.md`，同时核对 `src/docs/page-prds/game-companion-orders.md`。可传页面名、完整路由或 entryView，空白页面 PRD 保留原样。

- 按任务追加分组。例如 `npm run docs:pages -- orders workbench-orders states` 用于核对跨角色订单状态。子页共享行为另查父页，公共边界查 shared，布局、配色、动效、弹窗和图片查看分别查 layout、appearance、motion、dialogs、image-viewer。
- 不带参数生成全部分组。路由索引在 `.pm/client-docs/index.md`。每次先生成再读，局部生成仅刷新指定组。切勿编辑或提交这些副本。
- 只有原型目录的 `prd.md`、`spec.md` 参与原有整篇交接校验。分组缺少上下文、内容冲突或命令报错时，回查原文及相关 `.spec/` 补充资料。按需用 `rg -n --max-columns 100 --max-columns-preview '我的订单|orders|FR-82' src/prototypes/game-companion-client/{prd,spec}.md` 定位。
- 调整源文档后运行 `npm run docs:pages`。新增编号、标题或修改分段开头时同步维护 `scripts/client-doc-sections.json`。requirements 关联编号，prd 和 spec 按标题或行首匹配，后续正文沿用当前分组直到下一处分段。新路由复用已有页面时检查脚本中的别名。运行 `node --test scripts/client-doc-pages.test.mjs` 检查覆盖与隔离。

## 实现边界

- 一个原型目录就是主要隔离边界，页面组件、样式和素材优先留在对应原型目录内。
- 不为单个原型随意修改 `src/common/`、全局主题或共享工具。
- 多步骤或高风险修改先拆成短任务，逐项处理并维护当前状态。
- 一次只处理一个明确问题；遇到构建、运行或验收失败，先定位原因再继续。
- 完成后必须通过预览验收；纯视觉、文案、布局和素材调整不要求测试驱动。

## 默认平台与预览画布

- 未指定平台时，按 Windows 游戏陪玩平台客户端规划业务原型，PC 画布默认为 1920×1080 CSS 像素；客户端面向终端用户时仍注册为 `frontend`，不因桌面布局归为 `admin`。
- 预览工具保持画布布局尺寸不变，根据可用宽高等比缩小、居中显示，最大为 100%；浏览器窗口变小不代表产品进入移动端布局。
- 原型根节点以父容器为基准，优先使用 `w-full h-full min-h-0` 及 Flex/Grid 分区；长内容在对应区域滚动。避免以 `w-screen`、`h-screen`、`100vw`、`100vh` 定义客户端窗口尺寸。
- 画布是 DOM 容器，不是独立 iframe。CSS 媒体查询、Tailwind 的 `sm:` / `lg:` 等断点仍基于浏览器窗口；固定桌面布局不要依赖它们推导画布宽度，需要随容器变化时使用容器查询或父容器布局约束。
- 鼠标悬停、键盘焦点和区域滚动按桌面任务设计；窗口标题栏和窗口控制仅在页面需求要求时模拟，不代表已实现原生 Windows 能力。
- 用户明确指定移动端或 Web 时按指定平台设计；移动端预览仍为 400×852，工具栏允许手动切换。已有原型不因默认值调整批量改写。
- PC 固定画布只用于业务原型，工作台首页、文档和主题浏览仍使用工作区可用尺寸。

## 界面信息与可发现性

按 `skills/prototype-design/SKILL.md` 处理信息层级、可访问名称和操作后果，验收见 `rules/quality-gates-guide.md` 第 3 节。

## 原型与真实业务边界

- 原型默认使用 mock 数据和本地状态，不代表已接入真实数据源或后端服务。
- 固定数据、固定延时、假成功、静态弹窗和简化流程必须在对应 SPEC 中标记为“仅用于演示”。
- 原型实现可以模拟 PRD 中的真实流程，但不得用 mock 字段、事件顺序或本地状态推导真实接口、权限或持久化规则。
- 页面数据、状态和交互应能回溯到 SPEC 的 mock 映射及 PRD 的真实需求；发现冲突时先回到需求/设计对齐，不自行选择。
- 原型未实现但 PRD 要求的能力，要在 SPEC 的“未实现项”中列出，不得默认为已完成。

## 文档交接校验

在研发交付前运行：

```bash
npm run check:docs
node scripts/check-doc-handoff.mjs src/prototypes/<name>
```

- 默认校验 `src/prototypes/` 和 `src/docs/` 中的 PRD、SPEC 及补充模型文档。
- `--stage draft` 允许 PRD 暂时保留“待设计”的页面映射；研发交付使用默认的 `handoff` 阶段。
- 校验失败时，先修复文档边界、页面状态、需求编号或追踪关系，再进行原型验收。

## 原型类型判定

开始实现前，先回答“谁使用这个页面”：

| 类型 | 用户 | 放置位置 | 路由分类 | 示例 |
|------|------|----------|----------|------|
| 前端原型 | 终端用户 | `src/prototypes/<name>/` | `frontend` | 登录、首页、个人中心 |
| 后台原型 | 运营、管理员或内部员工 | `src/prototypes/<name>/` | `admin` | 仪表盘、用户管理、订单管理 |

后台原型可以使用表格、图表、侧栏、权限和高密度信息布局，但这些只是业务页面的表现形式，不代表它属于工具层。

必须遵守：

1. 业务页面一律放在 `src/prototypes/<name>/`。
2. 预览器能力一律放在 `tools/`。
3. 后台原型目录建议使用 `demo-admin-<name>`，并在 `tools/config/pages.ts` 的后台页面映射中注册；前端原型在前端页面映射中注册。运行时会分别生成 `category: 'admin'` 和 `category: 'frontend'`。
4. 开发前在任务摘要中写明：`对象类型`、`用户`、`内容目录`、`路由分类`。

## 文件结构与命名

```text
src/prototypes/<name>/
├── index.tsx              # 必需：入口和页面组装
├── <Name>View.tsx         # 推荐：展示 UI
├── use<Name>Logic.ts      # 推荐：交互逻辑
├── components/            # 可选：原型内部展示模块
├── hooks/                 # 可选：多个逻辑模块
├── pages/                 # 可选：多页面原型页面组件
├── docs/                  # 可选：目录 Markdown 文档
└── assets/                # 可选：原型专属素材

src/prototypes/style.css   # 多个原型共用的内容层样式
```

- 原型入口文件必须是 `index.tsx`。
- `index.tsx` 只负责调用逻辑模块并组装展示 UI；复杂状态、校验和事件流程放到 `use<Name>Logic.ts` 或 `hooks/`。
- `*View.tsx` 和 `components/` 内的展示模块只通过 props 接收数据、状态和回调，不直接处理业务流程。
- 原型目录名使用小写字母、数字、连字符，如前端原型 `demo-home`、后台原型 `demo-admin-orders`。
- 当目录名为 `untitled`、`untitled-*` 或显示名为「未命名」时，开始生成实际内容前应更新为有意义的目录名和 `@name`。
- 本项目当前不产出独立 `components` 资源；原型内部组件放在对应原型目录下的 `components/`。
- 原型目录文档放在当前原型的 `docs/` 下，例如 `src/prototypes/order-review/docs/prd-03-status.md`。

每个原型的 `index.tsx` 顶部建议包含面向用户的中文 `@name`，用于预览列表展示名：

```typescript
/**
 * @name 评审工作台
 */
```

## 样式归属

- `src/prototypes/style.css` 只维护两个及以上原型共用的内容层样式、变量和动画，不维护原型浏览工具的样式。
- 公共样式选择器必须使用 `prototype-` 前缀或其他明确命名空间，禁止使用容易冲突的全局 `.card`、`.modal`、`.sidebar` 等选择器。
- 单个原型的样式入口为 `src/prototypes/<name>/style.css`。业务样式可按模块与页面放在一起，共享样式放在原型内部的 `styles/`，按原有层叠顺序引入；如果该文件不断被其他原型复用，应迁移到公共 `style.css`。
- 展示 UI 中只保留语义化 className；不要在交互逻辑模块中写 className、内联视觉样式或 CSS。
- 工具栏、侧边栏、批注层等原型浏览工具样式继续放在工具层，不得写入原型公共样式。

## 内容层滚动条

原型内容 viewport 默认隐藏滚动条，但必须保留滚动能力。预览工具会在内容层滚动容器上统一应用 `prototype-content-scroll`，使用以下方式隐藏视觉上的拖动条：

```css
.prototype-content-scroll {
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.prototype-content-scroll::-webkit-scrollbar {
  display: none;
}
```

这条规则只隐藏滚动条，不得使用 `overflow: hidden` 替代。内容层仍必须支持触控滑动、鼠标滚轮和键盘滚动；工具层侧边栏、文档面板和批注面板的滚动条不受此规则影响。原型页面自身不要覆盖该行为，也不要为了隐藏滚动条禁用页面滚动。

## 多页面原型

单个原型可以包含多个页面，通过 URL hash 参数 `#page=<pageId>` 在原型内部定位：

```text
/home#page=home
/home#page=detail
```

多页面共用一个原型入口。每个独立页面单独实现为 `pages/<业务目录>/<Name>Page.tsx`，单页模块可省略业务目录。拆分规则见 [架构分层指南](architecture-guide.md#12-独立页面)。

只有需要侧栏预览的入口才在 `tools/config/pages.ts` 注册。每条预览路由保留独立的页面 PRD。多个入口可通过 `entryView` 和 `defaultHash` 复用同一页面，例如消息页的不同预设会话。

- `pageId` 命名使用小写字母、数字、连字符。
- 不带 `#page=` 时自动使用 `defaultPage`。
- 此路由完全在原型内部，不影响构建。

参考实现见 `src/prototypes/game-companion-client/ClientContent.tsx`。

## 弹窗（Modal/Overlay）开发规范

原型页面中的弹窗及遮罩必须保留在页面 DOM 内，优先复用满足此要求的公共组件；禁止使用 `@/components/ui/dialog` 等基于 Portal 的弹窗组件。原因如下：

- 弹窗作为页面 DOM 的子节点，元素选择器（`.selector` 或 `#id`）才能正确选中弹窗内的元素进行批注
- `data-overlay` 属性让批注层正确识别 overlay，控制弹窗内外元素的标注可见性
- `absolute` 定位相对于页面容器，不会因 Portal 导致层级或定位参考系错乱

组件选择：

客户端标准弹窗优先使用 `src/components/WindowsClient/` 的 `DialogPanel` 和 `src/themes/grayscale-prototype/components/standard-dialog.css`；二次确认使用主题的 `components/ConfirmationDialog.tsx`，内容须知使用主题的 `components/NoticeDialog.tsx`。具体模式、尺寸和例外以 `src/themes/grayscale-prototype/DESIGN.md` 及目标页面 SPEC 为准，不另套通用圆角、阴影或颜色示例。其他原型使用其所选主题的弹窗组件。

弹窗仍需满足以下批注与交互要求：

1. 遮罩相对业务画布定位，并提供项目内唯一的 `data-overlay` 标识。
2. 按需求支持关闭、返回和键盘操作；长内容在弹窗内部滚动。
3. 多个条目共用弹窗时，用当前选中项管理状态。
4. 核对公共组件是否已提供这些能力，避免重复实现。

### 批注定位：弹窗/浮层的展开标识

批注保存时会读取元素最近祖先上的弹窗标识，供工具层从「标注说明」点击批注时重新展开弹窗：

- 普通弹窗遮罩继续使用 `data-overlay="<唯一标识>"`。
- 不遮挡页面操作的浮层（如客户端「一键匹配」）使用 `data-reveal-overlay="<唯一标识>"`。它只用于批注定位，不会被批注层当作遮罩而隐藏页面批注。
- 同一浮层有多个状态时，按状态分别标注标识（如 `quick-match-matching`、`quick-match-notice`），并在浮层所在组件注册展开方式：

```tsx
import { registerOverlayReveal } from '@/lib/overlayReveal'

useEffect(() => registerOverlayReveal('<唯一标识>', () => {
  // 恢复到该标识对应的状态，例如打开弹窗并切换到对应层级
}), [])
```

工具层按 `overlayId` 调用注册的展开方式后轮询定位批注元素；未注册时退回点击 `data-overlay-trigger="<唯一标识>"` 的触发按钮。新增弹窗或浮层时，若批注需要能从列表直接定位，必须补齐上述标识或注册。

批注保存时还会记录原型内部路由（`window.location.hash`，如 `page=club-detail&club=club-001`；空值表示原型默认页面）。从其他内部页面点击批注时，工具先恢复该路由，再执行上述弹窗展开并定位元素。因此多页面原型不需要为每个页面额外注册展开方式，但页面内容应继续通过 hash 路由切换。

## 依赖与样式

- React 与 Hooks 直接从 `react` 导入。
- 第三方库按需导入，新增依赖必须同步更新 `package.json`。
- 使用 Tailwind CSS V4 时，入口样式文件需包含：

```css
@import "tailwindcss";
```

- 使用主题 CSS Variables 时，按所选 `DESIGN.md` 和主题规则引入，不复制另一套 token。

## 验收流程

使用 `tools/config/pages.ts` 中的实际预览路径，例如我的订单。脚本自行启动 Vite，避免与已运行的 1045 端口服务冲突。

```bash
node scripts/check-app-ready.mjs /game-companion-orders
```

关键返回字段：

- `status`: `READY` / `ERROR` / `TIMEOUT`。
- `targetUrl`: 本次验收目标地址。
- `errors`: 构建、运行时或页面加载错误列表。

错误处理：

- `ERROR`：按 `errors` 修复后重新执行验收脚本，直到通过。
- `TIMEOUT`：优先排查 dev server 启动、端口、长任务和运行时阻塞。
- 修复时先处理构建、启动和运行时报错，再处理交互与视觉问题；一次只修一个明确问题，修完重新验收。

## 最小清单

- [ ] `index.tsx` 完整存在。
- [ ] `index.tsx` 顶部有清晰的 `@name`。
- [ ] 占位原型已更新为有意义的目录名和显示名。
- [ ] 新增依赖已写入 `package.json`。
- [ ] `check-app-ready.mjs` 原型验收通过。
- [ ] 已标记 mock 数据、模拟交互和原型未实现项，未将其当作生产逻辑。
- [ ] `check-doc-handoff.mjs` 文档交接校验通过。
