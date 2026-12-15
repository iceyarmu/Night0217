# 项目美术素材

- **首选方案（Nano Banana）**：生图或改图优先通过内置 `image-generator` 子代理（Nano Banana）生成并保存至 `public/`，支持参考现有立绘/CG 保持画风与人物外观一致。
- **备选方案（GPT Image）**：需要使用 GPT Image 生图或改图时，可以通过 OpenAI 兼容 API 调用 `gpt-image-2.6-flare` 或 `gpt-image-2.6-sunburst`。
- 从运行环境读取 `OPENAI_BASE_URL` 和 `OPENAI_API_KEY`，保留网关路径前缀。密钥仅供本地生成工具使用，避免写入代码、前端资源和日志。
- 当前网关的 SDK 基址需要以 `/v1` 结尾。若环境变量中缺少这一段，在调用工具的进程中补齐一次。生图使用 `images/generations`，改图使用 `images/edits`。

# 剧情剧本与游戏文案规范

- 凡涉及撰写、改写或审查任何章节剧本、角色台词、手机聊天、选项文案、界面提示与小游戏引导，**必须先读取并严格遵循** `.agents/skills/cn-romance-suspense-vn/SKILL.md`（及其 `references/` 参考文档）。
- 坚持**先有成立的纯文本剧本，再配视觉与交互**，禁止迁就旧场景硬拼剧情；禁止出现 AI 翻译腔、网文套话、港台地区错位词和策划说明书式 UI 术语。
- 每次产出剧本或文案改稿后，运行 `python .agents/skills/cn-romance-suspense-vn/scripts/audit_script.py <文件>` 完成禁词与短句节奏自检。
