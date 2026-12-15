"""Package the public website without backend source, databases or credentials."""
from pathlib import Path
import shutil
root = Path(__file__).resolve().parent
out = root / 'dist'
if out.exists(): shutil.rmtree(out)
out.mkdir()
for name in ['index.html','vehicle.html','technology.html','about.html','faq.html','contact.html','prebook.html','team.html','team.css','products.html','products.css','products.js','wren-finish-teal.webp','wren-finish-silver.webp','wren-finish-sunset.webp','technology-redirect.js','wren.css','wren.js','wren-motion.css','wren-motion.js','wren-menu.css','wren-menu.js','wren-footer.css','wren-spatial.css','wren-spatial.js','wren-logo.svg','wren-logo-light.svg','wren-logo-compact.svg','wren-logo-compact-light.svg','wren-mark.svg','wren-mark-light.svg','favicon.svg','favicon-32.png','apple-touch-icon.png','wren-config.js','gsap.min.js','ScrollTrigger.min.js','styles.css','script.js','shock-absorber.html','privacy-policy.html','terms.html','unsubscribe.html']:
    shutil.copy2(root / name, out / name)
shutil.copytree(root / 'assets', out / 'assets', ignore=shutil.ignore_patterns('legacy-study.*'))
(out / 'wren-config.js').write_text('window.wrenForms = {};\n')
print('Static website built in dist/ with demo forms.')
