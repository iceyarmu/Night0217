# 项目美术素材

- 需要使用 GPT Image 生图或改图时，可以通过 OpenAI 兼容 API 调用 `gpt-image-2.6-flare` 或 `gpt-image-2.6-sunburst`。
- 从运行环境读取 `OPENAI_BASE_URL` 和 `OPENAI_API_KEY`，保留网关路径前缀。密钥仅供本地生成工具使用，避免写入代码、前端资源和日志。
- 当前网关的 SDK 基址需要以 `/v1` 结尾。若环境变量中缺少这一段，在调用工具的进程中补齐一次。生图使用 `images/generations`，改图使用 `images/edits`。
