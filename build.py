"""Package the public website without backend source, databases or credentials."""
from pathlib import Path
import shutil
root = Path(__file__).resolve().parent
out = root / 'dist'
if out.exists(): shutil.rmtree(out)
out.mkdir()
for name in ['index.html','vehicle.html','showroom.html','technology.html','about.html','faq.html','contact.html','prebook.html','products.html','team.html','careers.html','newsletter-preferences.html','intake.js','wren.css','premium.css','wren.js','wren-config.js','styles.css','script.js','shock-absorber.html','privacy-policy.html','terms.html','unsubscribe.html']:
    shutil.copy2(root / name, out / name)
shutil.copytree(root / 'assets', out / 'assets', ignore=shutil.ignore_patterns('legacy-study.*'))
(out / 'wren-config.js').write_text('window.wrenForms = {};\n')
print('Static website built in dist/ with demo forms.')
