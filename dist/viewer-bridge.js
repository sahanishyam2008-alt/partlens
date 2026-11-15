// Keep the existing financial UI authoritative; 3D objects carry canonical category IDs.
window.PartLensBridge={select:id=>selectPart(id),name:id=>parts[id]?.name||id};
const selectionBefore3D=selectPart;
selectPart=function(id){selectionBefore3D(id);window.PartLens3D?.select(id)};
const layerBefore3D=setLayer;
setLayer=function(layer){layerBefore3D(layer);window.PartLens3D?.assembly(layer)};
document.querySelectorAll('[data-model]').forEach(b=>b.addEventListener('click',()=>{window.PartLensModel=b.dataset.model;window.PartLens3D?.reset()}));
const financialReset3D=document.querySelector('#reset').onclick;document.querySelector('#reset').onclick=()=>{financialReset3D();window.PartLensModel='14';window.PartLens3D?.assembly('assembled');document.querySelector('#reset3d').click()};
