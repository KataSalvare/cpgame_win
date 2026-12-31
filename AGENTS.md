# 项目协作入口

中文回复，每次以 🐱喵 结尾。交付说明改动、验证命令与结果、未验证项或风险、是否提交/推送。需要验收时给出页面路径、地址或截图。

## 开始前

- 开发前检查分支、工作区并 fetch 远端 main、dev。在 dev 开发，若在 main 则保留本地改动安全切回 dev。确保 dev 包含最新 main，优先快进，分叉或冲突保留双方改动，禁止重置或强推覆盖历史。
- 优先级为用户明确要求 > 本文件 > rules/ > PRD、SPEC、README 中的事实约束 > 代码。技能只提供方法。无法判定的冲突标记“待确认”。
- 先定位目标文件，用目录、标题或关键词选读相关段落。引用是索引，无需递归通读。涉及共享状态、跨页流程或全局约束时追踪相关调用和规则，证据不足再扩大范围。

## 按任务选读

新增功能前写明对象类型、使用者、内容位置及业务路由分类。工作台（预览、批注、评审）放 tools/，前端和后台原型都放 src/prototypes/<name>/，分别用 frontend、admin。src/ 不得依赖 tools/，跨层使用 @/、@tools/。

下表文件均在 rules/，只读命中任务的章节。术语与画布原理见 CONTEXT.md，启动与常用入口见 README.md。

| 任务 | 规则 |
| --- | --- |
| 目录归属、跨层引用、动态导入 | architecture-guide.md |
| 业务原型实现 | prototype-development-guide.md |
| 页面设计、视觉或布局 | design-guide.md 和仓库根目录下的 skills/prototype-design/SKILL.md |
| 状态与路由、公共组件、主题、资源 | 分别查 prototype-state-and-route-guide.md、component-guide.md、theme-guide.md、resource-management-guide.md |
| 调试 | debugging-guide.md，界面问题加查 design-guide.md |
| 新建或大改需求、方向不明 | requirements-alignment-guide.md |
| 文档编写、PRD/SPEC 交接 | documentation-guide.md，需求变更查 requirements-alignment-guide.md |
| Worker、KV、部署、批注 API | cloudflare-deployment-guide.md |
| 验收、提交或推送 | quality-gates-guide.md，提交、推送或修改 Hook 另查 git-hooks-guide.md |

## 业务原型

- 默认项目为 src/prototypes/game-companion-client/。从 tools/config/pages.ts 查路由和入口。每个侧栏预览路由独立关联 src/docs/page-prds/ 下的 PRD，文件名去掉路由首个斜杠，其余斜杠换成连字符，加 .md。页面 PRD 由用户编辑，禁止从实现或 mock 补写需求。
- 客户端先跑 `npm run docs:pages -- <entryView>`，按输出路径只读目标分组的 prd.md、spec.md，并核对路由 PRD。共享约束按需追加 shared、states、layout 等分组。关联流程、补充模型或拆分失败时按关键词及 FR/AC 回查原文。仅编辑源文档，改后重新生成。演示数据不能推导正式业务规则。
- 默认 Windows PC 1920×1080 CSS 像素，工作台只等比缩小，保留双端预览。指定移动端或 Web 时按要求设计。优先通过布局表达信息，避免多余标签和说明。
- 客户端页面设计或视觉调整前先读 src/themes/grayscale-prototype/DESIGN.md 的模式边界与适用规范，核对页面 SPEC，优先复用 src/components/WindowsClient/。主题变更同步核对 SPEC。完成后预览灰阶、高保真及受影响状态。

## 验收与交付

- 按质量门禁取检查并集。代码跑 npm run lint 和 npm run build，业务原型及交接文档加跑 npm run check:docs 并预览目标页。浏览器优先用 Codex 内置浏览器，无法完成时再换工具。Hook 不能替代交互验收。
- Worker 或 wrangler.jsonc 变更加跑 Wrangler dry-run，批注读写用本地 KV 验证。生产绑定 ANNOTATIONS_KV，键 annotations。当前批注 API 无身份校验、租户隔离或敏感数据保护。
- 除规定的分支同步外，不自动建分支、合并或发布。commit、push 各需明确授权，默认仅针对 dev。操作前核对分支、远端、文件，排除无关改动。获准推送后，准备提交前必须按 git-hooks-guide.md 执行版本检查及 Hook。
- 仅在用户明确确认合入 main 后，从 dev 合入已验收的提交，优先快进，不夹带后续提交。完成后自动切回 dev，同步并核对当前分支及最新 main 已被包含。
