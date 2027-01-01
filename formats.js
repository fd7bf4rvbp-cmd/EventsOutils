/* ArchiEvents - interoperability formats for diagram editors. No external service. */
(function(){
"use strict";
function xml(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c];});}
function number(v,fallback){var n=Number(v);return Number.isFinite(n)?n:fallback;}
function colorFor(kind){return ({Fibre:"#09968D",Ethernet:"#477AC8",Trunk:"#8054CC",PoE:"#E79322","Wi-Fi":"#D85A92",Autre:"#718294"})[kind]||"#718294";}
function fillFor(kind){return ({orange:"#fff3e4",meraki:"#eaf2fe",autre:"#eff3f8"})[kind]||"#eff3f8";}
function safeNodes(p){return Array.isArray(p.nodes)?p.nodes.filter(n=>n&&typeof n.id==="string").slice(0,1000):[];}
function safeLinks(p){return Array.isArray(p.links)?p.links.filter(l=>l&&typeof l.source==="string"&&typeof l.target==="string").slice(0,3000):[];}
function drawio(project){
 var nodes=safeNodes(project),links=safeLinks(project),mapping=new Map(),cells=['<mxCell id="0"/>','<mxCell id="1" parent="0"/>'];
 nodes.forEach(function(n,i){mapping.set(n.id,"n"+(i+2));
  var label=xml((n.name||n.model||"Équipement"))+"&lt;br&gt;&lt;font style=&quot;font-size:10px;color:#6b7480&quot;&gt;"+xml(n.model||"")+(n.ip?" · "+xml(n.ip):"")+"&lt;/font&gt;";
  var style="rounded=1;whiteSpace=wrap;html=1;arcSize=12;strokeColor=#ced8e2;fillColor="+fillFor(n.brand)+";fontColor=#1a2939;align=center;verticalAlign=middle;spacing=6;";
  cells.push('<mxCell id="'+mapping.get(n.id)+'" value="'+label+'" style="'+style+'" vertex="1" parent="1"><mxGeometry x="'+number(n.x,100)+'" y="'+number(n.y,100)+'" width="217" height="87" as="geometry"/></mxCell>');
 });
 links.forEach(function(l,i){if(!mapping.has(l.source)||!mapping.has(l.target))return;
  var color=colorFor(l.kind),shape=l.shape||"stairs",flow=l.direction||"none";
  var style="html=1;rounded=0;strokeColor="+color+";strokeWidth=2;edgeStyle="+(shape==="stairs"?"orthogonalEdgeStyle":shape==="curve"?"elbowEdgeStyle":"none")+";";
  if(shape==="curve")style+="curved=1;";if(l.kind==="Wi-Fi")style+="dashed=1;";
  if(flow==="forward"||flow==="both")style+="endArrow=block;endFill=1;";
  if(flow==="backward"||flow==="both")style+="startArrow=block;startFill=1;";
  var label=xml((l.sourcePort||"?")+" → "+(l.targetPort||"?")+(l.vlan?" · VLAN "+l.vlan:""));
  var waypoints=l.bend&&Number.isFinite(l.bend.x)&&Number.isFinite(l.bend.y)?'<Array as="points"><mxPoint x="'+l.bend.x+'" y="'+l.bend.y+'"/></Array>':"";
  cells.push('<mxCell id="e'+(i+2)+'" value="'+label+'" style="'+style+'" edge="1" parent="1" source="'+mapping.get(l.source)+'" target="'+mapping.get(l.target)+'"><mxGeometry relative="1" as="geometry">'+waypoints+'</mxGeometry></mxCell>');
 });
 return '<?xml version="1.0" encoding="UTF-8"?>\n<mxfile host="app.diagrams.net" agent="ArchiEvents" version="24.7.17"><diagram id="archievents-1" name="'+xml(project.name||"Synoptique")+'"><mxGraphModel dx="1400" dy="900" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="1654" pageHeight="1169" math="0" shadow="0"><root>'+cells.join("")+'</root></mxGraphModel></diagram></mxfile>';
}
function visio(project){
 var nodes=safeNodes(project),links=safeLinks(project),xmax=0,ymax=0;
 nodes.forEach(function(n){xmax=Math.max(xmax,number(n.x,0)+290);ymax=Math.max(ymax,number(n.y,0)+160);});
 var W=Math.max(11,(xmax+90)/96),H=Math.max(8,(ymax+120)/96),scale=96;
 function f(x){return (Math.round(x*100000)/100000).toString();}
 function xy(x,y){return {x:x/scale,y:H-y/scale};}
 var shapes=[],connects=[],ids=new Map(),next=1;
 nodes.forEach(function(n){var id=next++,x=number(n.x,100),y=number(n.y,100),w=217/scale,h=87/scale;
  ids.set(n.id,id);
  var pin=xy(x+217/2,y+87/2),title=xml((n.name||n.model||"Équipement")+"\n"+(n.model||"")+(n.ip?"\n"+n.ip:""));
  shapes.push('<Shape ID="'+id+'" NameU="Equipment'+id+'" Type="Shape"><XForm><PinX>'+f(pin.x)+'</PinX><PinY>'+f(pin.y)+'</PinY><Width>'+f(w)+'</Width><Height>'+f(h)+'</Height><LocPinX>'+f(w/2)+'</LocPinX><LocPinY>'+f(h/2)+'</LocPinY><Angle>0</Angle></XForm>'+
  '<Line><LineColor>#a7b6c8</LineColor><LineWeight>0.015</LineWeight></Line><Fill><FillForegnd>'+fillFor(n.brand)+'</FillForegnd><FillPattern>1</FillPattern></Fill>'+
  '<Char IX="0"><Font>0</Font><Color>#24354a</Color><Size>0.12</Size></Char><Para IX="0"><HorzAlign>1</HorzAlign></Para>'+
  '<Geom IX="0"><MoveTo IX="1"><X>0</X><Y>0</Y></MoveTo><LineTo IX="2"><X>'+f(w)+'</X><Y>0</Y></LineTo><LineTo IX="3"><X>'+f(w)+'</X><Y>'+f(h)+'</Y></LineTo><LineTo IX="4"><X>0</X><Y>'+f(h)+'</Y></LineTo><LineTo IX="5"><X>0</X><Y>0</Y></LineTo></Geom><Text>'+title+'</Text></Shape>');
 });
 var byId=new Map(nodes.map(function(n){return [n.id,n];}));
 function anchor(node,peer,side){var x=number(node.x,0),y=number(node.y,0),otherx=number(peer.x,0)+108.5,othery=number(peer.y,0)+43.5;
  if(!side||side==="auto")side=Math.abs(otherx-(x+108.5))>=Math.abs(othery-(y+43.5))?(otherx>=x+108.5?"right":"left"):(othery>=y+43.5?"bottom":"top");
  var pt=side==="top"?[x+108.5,y]:side==="bottom"?[x+108.5,y+87]:side==="left"?[x,y+43.5]:[x+217,y+43.5];
  return xy(pt[0],pt[1]);
 }
 links.forEach(function(l){var a=byId.get(l.source),b=byId.get(l.target);if(!a||!b)return;var id=next++,start=anchor(a,b,l.sourceFace),end=anchor(b,a,l.targetFace);
  var left=Math.min(start.x,end.x),bottom=Math.min(start.y,end.y),w=Math.max(.001,Math.abs(end.x-start.x)),h=Math.max(.001,Math.abs(end.y-start.y));
  var pinx=left+w/2,piny=bottom+h/2;
  var sx=start.x-left,sy=start.y-bottom,ex=end.x-left,ey=end.y-bottom;
  var text=xml((l.sourcePort||"?")+" → "+(l.targetPort||"?")+(l.vlan?" · VLAN "+l.vlan:""));
  var geom='<MoveTo IX="1"><X>'+f(sx)+'</X><Y>'+f(sy)+'</Y></MoveTo>';
  if(l.shape==="stairs"){var mx=(sx+ex)/2;geom+='<LineTo IX="2"><X>'+f(mx)+'</X><Y>'+f(sy)+'</Y></LineTo><LineTo IX="3"><X>'+f(mx)+'</X><Y>'+f(ey)+'</Y></LineTo>';}
  geom+='<LineTo IX="4"><X>'+f(ex)+'</X><Y>'+f(ey)+'</Y></LineTo>';
  shapes.push('<Shape ID="'+id+'" NameU="Link'+id+'" Type="Shape"><XForm><PinX>'+f(pinx)+'</PinX><PinY>'+f(piny)+'</PinY><Width>'+f(w)+'</Width><Height>'+f(h)+'</Height><LocPinX>'+f(w/2)+'</LocPinX><LocPinY>'+f(h/2)+'</LocPinY><Angle>0</Angle></XForm><XForm1D><BeginX>'+f(start.x)+'</BeginX><BeginY>'+f(start.y)+'</BeginY><EndX>'+f(end.x)+'</EndX><EndY>'+f(end.y)+'</EndY></XForm1D><Line><LineColor>'+colorFor(l.kind)+'</LineColor><LineWeight>0.025</LineWeight></Line><Geom IX="0">'+geom+'</Geom><Text>'+text+'</Text></Shape>');
  connects.push('<Connect FromSheet="'+id+'" FromCell="BeginX" ToSheet="'+ids.get(l.source)+'" ToCell="PinX"/><Connect FromSheet="'+id+'" FromCell="EndX" ToSheet="'+ids.get(l.target)+'" ToCell="PinX"/>');
 });
 var meta='<DocumentProperties><Creator>ArchiEvents</Creator><Title>'+xml(project.name||"Synoptique")+'</Title></DocumentProperties>';
 return '<?xml version="1.0" encoding="UTF-8"?>\n<VisioDocument xmlns="http://schemas.microsoft.com/visio/2003/core" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xml:space="preserve">'+meta+
 '<Pages><Page ID="0" NameU="ArchiEvents" Name="ArchiEvents"><PageSheet><PageProps><PageWidth>'+f(W)+'</PageWidth><PageHeight>'+f(H)+'</PageHeight></PageProps></PageSheet><Shapes>'+shapes.join("")+'</Shapes><Connects>'+connects.join("")+'</Connects></Page></Pages></VisioDocument>';
}
window.ArchiFormats=Object.freeze({drawio:drawio,visio:visio});
})();
