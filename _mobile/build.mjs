import {copyFileSync,mkdirSync,existsSync,readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
mkdirSync('www',{recursive:true});
for(const file of ['studio.css','studio.js','diagnostic.js','teaching.js','applications.js','trail.svg'])
 copyFileSync('../'+file,'www/'+file);
const html=readFileSync('../index.html','utf8');
writeFileSync('www/index.html',html.replace('</head>','<style>body{margin-top:env(safe-area-inset-top)!important;margin-bottom:env(safe-area-inset-bottom)!important}</style></head>'));
for(const target of ['android','ios']){
 execFileSync('node_modules/.bin/cap',[existsSync(target)?'sync':'add',target],{stdio:'inherit'});
}
// Keep locally saved learner history out of Android's cloud backup.
const manifest='android/app/src/main/AndroidManifest.xml';
const xml=readFileSync(manifest,'utf8').replace('android:allowBackup="true"','android:allowBackup="false"');
if(!xml.includes('android:allowBackup="false"'))throw new Error('Verify Android backup settings');
writeFileSync(manifest,xml);
