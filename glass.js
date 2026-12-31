/*
 * Refractively website optics.
 * SVG backdrop/displacement + RGB recombination technique adapted from
 * React Bits GlassSurface by David Haz, c39f1f6 (see media/React-Bits-LICENSE.md).
 * This is integrated with the Refractively website, not a standalone component.
 */
'use strict';
(() => {
  const valid = CSS.supports('backdrop-filter','url(#test)') &&
    !/Firefox/.test(navigator.userAgent) &&
    !(/Safari/.test(navigator.userAgent) && !/Chrome|Chromium|Edg/.test(navigator.userAgent));
  if (!valid || !window.ResizeObserver) return;
  const svgNS = 'http://www.w3.org/2000/svg';
  const filters = document.createElementNS(svgNS,'svg');
  filters.setAttribute('aria-hidden','true');
  filters.setAttribute('width','0');
  filters.setAttribute('height','0');
  filters.classList.add('glass-filters');
  const defs = document.createElementNS(svgNS,'defs');
  filters.append(defs);
  document.body.prepend(filters);
  function node(tag, attrs) {
    const el=document.createElementNS(svgNS,tag);
    Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,String(v)));
    return el;
  }
  // Generate a neutral-center, beveled-edge displacement map only on resize.
  // x/y are the signed direction toward the rounded rectangle's perimeter.
  function bevelMap(w,h,r,edge){
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    const c=canvas.getContext('2d',{alpha:false});
    if(!c) return null;
    const img=c.createImageData(w,h);
    const cx=w/2,cy=h/2,rx=cx-r,ry=cy-r;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const px=x+.5-cx,py=y+.5-cy;
      const qx=Math.abs(px)-rx,qy=Math.abs(py)-ry;
      const ax=Math.max(qx,0),ay=Math.max(qy,0);
      const len=Math.hypot(ax,ay);
      const d=len+Math.min(Math.max(qx,qy),0)-r;
      const depth=Math.max(0,-d);
      const t=Math.max(0,Math.min(1,1-depth/edge));
      const power=t*t*(3-2*t);
      let nx=0,ny=0;
      if(len>.0001){nx=ax/len*Math.sign(px);ny=ay/len*Math.sign(py)}
      else if(qx>qy){nx=Math.sign(px)}else{ny=Math.sign(py)}
      const i=(y*w+x)*4;
      img.data[i]=128+Math.round(nx*power*104);
      img.data[i+1]=128+Math.round(ny*power*104);
      img.data[i+2]=128;
      img.data[i+3]=255;
    }
    c.putImageData(img,0,0);
    return canvas.toDataURL('image/png');
  }
  document.querySelectorAll('[data-glass]').forEach((el,index)=>{
    const id='refractively-optic-'+index;
    const filter=node('filter',{id,x:'-12%',y:'-25%',width:'124%',height:'150%','color-interpolation-filters':'sRGB',primitiveUnits:'userSpaceOnUse'});
    const map=node('feImage',{x:0,y:0,width:1,height:1,preserveAspectRatio:'none',result:'map'});
    filter.append(map);
    const scale=el.dataset.glass==='nav'?13:19;
    const colors=['red','green','blue'];
    const matrices=[
      '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0',
      '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0',
      '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0'
    ];
    colors.forEach((color,i)=>{
      filter.append(node('feDisplacementMap',{in:'SourceGraphic',in2:'map',scale:-(scale+i*1.25),xChannelSelector:'R',yChannelSelector:'G',result:'d'+color}));
      filter.append(node('feColorMatrix',{in:'d'+color,type:'matrix',values:matrices[i],result:color}));
    });
    filter.append(node('feBlend',{in:'red',in2:'green',mode:'screen',result:'rg'}));
    filter.append(node('feBlend',{in:'rg',in2:'blue',mode:'screen',result:'rgb'}));
    filter.append(node('feGaussianBlur',{in:'rgb',stdDeviation:'.35'}));
    defs.append(filter);
    let frame=0,last='';
    const update=()=>{
      const rect=el.getBoundingClientRect();
      const w=Math.round(rect.width),h=Math.round(rect.height);
      if(w<8||h<8)return;
      const radius=Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius)||24,h/2,w/2);
      const key=[w,h,radius].join('/');
      if(key===last)return;
      last=key;
      const data=bevelMap(w,h,radius,Math.min(13,h/3));
      if(!data)return;
      map.setAttribute('width',w);map.setAttribute('height',h);map.setAttribute('href',data);
      // URL filters are only used on supporting Chromium engines. Other browsers
      // get the same readable layered frost surface without refraction.
      el.style.setProperty('--optic','url(#'+id+')');
      el.classList.add('has-optic');
    };
    new ResizeObserver(()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(update)}).observe(el);
    update();
  });
})();
