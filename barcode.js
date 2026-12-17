// EAN digits in modules; G uses the reverse of R and R is the complement of L.
const left = ["0001101","0011001","0010011","0111101","0100011","0110001","0101111","0111011","0110111","0001011"];
const right = left.map(bits => [...bits].map(b => b==="1"?"0":"1").join(""));
const reverse = value => [...value].reverse().join("");
const alternate = right.map(reverse);
const parity = ["LLLLLL","LLGLGG","LLGGLG","LLGGGL","LGLLGG","LGGLLG","LGGGLL","LGLGLG","LGLGGL","LGGLGL"];

export function validCode(code) {
  if (!/^(?:\d{8}|\d{12,14})$/.test(code)) return false;
  return [...code].reverse().reduce((sum,d,i) => sum+Number(d)*(i%2?3:1),0)%10===0;
}

function readModules(bits, digits) {
  const middle=3+digits*7;
  if (!bits.startsWith("101") || bits.slice(middle,middle+5)!=="01010" || !bits.endsWith("101")) return "";
  let code="", pattern="";
  for(let i=0;i<digits;i++){
    const word=bits.slice(3+7*i,10+7*i);
    let n=left.indexOf(word);
    if(n>=0)pattern+="L";
    else {n=alternate.indexOf(word);pattern+="G";}
    if(n<0)return "";
    code+=n;
  }
  if(digits===6){const prefix=parity.indexOf(pattern);if(prefix<0)return "";code=prefix+code;}
  else if(pattern!=="LLLL")return "";
  for(let i=0;i<digits;i++){
    const start=middle+5+7*i, n=right.indexOf(bits.slice(start,start+7));
    if(n<0)return "";
    code+=n;
  }
  return validCode(code)?code:"";
}

export function readLine(values) {
  const dark=Math.min(...values), light=Math.max(...values);
  if(light-dark<40)return "";
  const threshold=(dark+light)/2;
  const runs=[];
  for(let i=0;i<values.length;i++){
    const ink=values[i]<threshold;
    if(!runs.length||ink!==runs[runs.length-1].ink)runs.push({ink,start:i});
  }
  runs.push({start:values.length});
  for(let i=0;i<runs.length;i++){
    if(!runs[i].ink)continue;
    for(const digits of [6,4]){
      const end=i+11+8*digits;
      if(!runs[end])continue;
      const start=runs[i].start, count=11+14*digits, pitch=(runs[end].start-start)/count;
      if(pitch<1 || Math.abs(runs[i+1].start-start-pitch)>pitch*.8)continue;
      let bits="";
      for(let m=0;m<count;m++)bits+=values[Math.floor(start+(m+.5)*pitch)]<threshold?"1":"0";
      const code=readModules(bits,digits)||readModules(reverse(bits),digits);
      if(code)return code;
    }
  }
  return "";
}

export async function barcodeFromPhoto(file) {
  const bitmap=await createImageBitmap(file);
  try {
    if("BarcodeDetector" in window){
      try{const matches=await new BarcodeDetector().detect(bitmap);
        for(const m of matches)if(validCode(m.rawValue))return m.rawValue;
      }catch{/* Fall back to scan lines on browsers with limited format support. */}
    }
    const canvas=document.createElement("canvas"), scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    const ctx=canvas.getContext("2d",{willReadFrequently:true});ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    for(const vertical of [false,true]){
      for(const fraction of [.5,.4,.6,.3,.7,.2,.8]){
        const w=canvas.width,h=canvas.height;
        const pixels=vertical?ctx.getImageData(Math.floor(w*fraction),0,1,h):ctx.getImageData(0,Math.floor(h*fraction),w,1);
        const row=[];
        for(let j=0;j<pixels.data.length;j+=4)row.push((pixels.data[j]*3+pixels.data[j+1]*6+pixels.data[j+2])/10);
        const code=readLine(row);if(code)return code;
      }
    }
    return "";
  }finally{bitmap.close();}
}
