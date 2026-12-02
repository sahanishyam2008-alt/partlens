const fs=require('node:fs'),vm=require('node:vm');
const csv=require('./dist/purchases.js');
const app=fs.readFileSync(__dirname+'/dist/app.js','utf8');
const context={}; vm.createContext(context);
vm.runInContext(app.slice(0,app.indexOf('const purchaseRows='))+';this.catalog=parts;',context);
const cases=JSON.parse(fs.readFileSync(__dirname+'/test-data/manifest.json','utf8'));
const results=cases.map(test=>{
 const start=Date.now();
 try {
  const rows=csv.parse(fs.readFileSync(__dirname+'/test-data/'+test.file,'utf8'),context.catalog);
  const mismatches=rows.flatMap((r,i)=>r.component!==test.expected?.[i]?[{record:i+2,description:r.description,expected:test.expected?.[i],actual:r.component}]:[]);
  const expectedSpend=test.expectedCents;
  if(rows.length!==test.expected?.length) throw Error('Source row count changed');
  if(csv.summary(rows).total!==expectedSpend || csv.summary(rows).approved!==0) throw Error('Unreviewed totals incorrect');
  rows.forEach(r=>{if(r.component)r.status='approved'});
  if(csv.summary(rows).approved!==rows.filter(r=>r.component).reduce((n,r)=>n+r.quantity*r.cents,0)) throw Error('Approved totals incorrect');
  const output=csv.exportCSV(rows,context.catalog);
  const roundtrip=csv.parse(output,context.catalog);
  if(roundtrip.length!==rows.length || csv.summary(roundtrip).total!==expectedSpend) throw Error('Export roundtrip lost rows or money');
  return {file:test.file,pass:!test.error&&!mismatches.length,rows:rows.length,mismatches,ms:Date.now()-start};
 } catch(e) {return {file:test.file,pass:!!test.error && e.name==='Error',error:e.message,ms:Date.now()-start};}
});
const report={passed:results.filter(r=>r.pass).length,total:results.length,results};
fs.writeFileSync(__dirname+'/test-data/results.json',JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
if(report.passed!==report.total) process.exitCode=1;
