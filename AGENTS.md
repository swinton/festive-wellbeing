# The Centre for Festive Wellbeing
Follow #9 and #1–8. Keep participation voluntary and gifts unconditional. Use warm British English.
Keep public/ static, src/ synchronous, benchmark/ synthetic only and deploy/ operational.
Never log or save submissions. Exclude personal details, private card text, secrets and photographs.
Run npm test before integration. Mark mocks explicitly. Require approval before paid deployment and verify the URL before creating QR material.

## Delivery decisions
#1 → #2 → parallel #3, #5 and #6. #3 feeds #4 using the same inference adapter as #5. Integrate before #7 and #8. Use the supplied canonical SVG. Gate real release on measured model performance.
POST /verify multipart field image. GET /health returns {mode:'mock'|'ollama'}.
Success {mode,evidence:'sufficient',scores:{completeness,mapping,palette,craftsmanship},observations:string[],score:number,grade:string,feedback:string}. Insufficient returns {mode,evidence:'insufficient',scores:null,observations:string[],feedback:string}. Errors {error:string}. Scores are integers 0–100. Round weighted total half up before grading.
