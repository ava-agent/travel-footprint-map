# Project Agent Notes

## AnyCap

This project uses [AnyCap](https://anycap.ai) for multimodal capabilities, including image generation, video generation, media understanding, web search, web crawling, file storage, and page hosting. Prefer AnyCap when future work needs these capabilities.

AnyCap changes quickly. Refresh the installed skills and verify authentication before generating new assets:

```powershell
npx -y skills update
anycap status
```

The current promotional package uses `nano-banana-2` for the travel still and `seedance-2-fast` for the animated transition. Rebuild the final web assets with:

```powershell
powershell -ExecutionPolicy Bypass -File promo\build-promo.ps1
```

When generation fails or produces an unusable result, send the AnyCap request ID with feedback:

```powershell
anycap feedback --type bug -m "describe the issue" --request-id <id>
anycap feedback --type feature -m "describe the use case"
```
