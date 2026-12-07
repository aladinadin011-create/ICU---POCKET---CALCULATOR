import {fmt} from './model.mjs';

export function drawSodiumChart(container, projection) {
  const {points,goal,na,tbw,c,simulationRate}=projection;
  if(!points.length)return;
  const predict=hour=>{
    const liters=simulationRate*hour/1000;
    return na+(c-na)*liters/(tbw+liters);
  };
  const up=projection.direction==='up';
  const bandLow=up?na+4:na-10;
  const bandHigh=up?na+6:na-8;
  const bandLabel=up?'Pita kenaikan 4–6 mEq/L':'Pita penurunan 8–10 mEq/L';
  const ceiling=up?na+8:null;
  const values=[...points.map(p=>p.na),goal,bandLow,bandHigh,ceiling??na];
  const low=Math.floor(Math.min(...values)-1);
  const high=Math.ceil(Math.max(...values)+1);
  const x=hour=>48+hour/24*292;
  const y=value=>199-(value-low)/(high-low)*166;
  const curve=Array.from({length:49},(_,i)=>x(i/2)+','+y(predict(i/2))).join(' ');
  const chart=document.createElement('section');
  chart.className='panel sodium-chart';
  chart.innerHTML='<h2>Prediksi natrium selama 24 jam</h2>'+
    '<p class="muted">Model pada laju tetap. Pilih jam untuk membaca nilai prediksi.</p>'+
    '<svg viewBox="0 0 360 230" role="img" aria-label="Grafik Na terhadap waktu dengan target dan pita konservatif">'+
    '<text x="48" y="20">Na (mEq/L)</text>'+
    '<path class="chart-axis" d="M48 33 V199 H340"/>'+
    '<rect class="chart-band" x="48" y="'+y(bandHigh)+'" width="292" height="'+(y(bandLow)-y(bandHigh))+'"/>'+
    '<path class="chart-target" d="M48 '+y(goal)+' H340"/>'+
    (up?'<path class="chart-ceiling" d="M48 '+y(ceiling)+' H340"/>':'')+
    [low,Math.round((low+high)/2),high].map(value=>'<text text-anchor="end" x="42" y="'+(y(value)+4)+'">'+fmt(value,0)+'</text>').join('')+
    '<polyline class="chart-curve" points="'+curve+'"/>'+
    points.map(pt=>'<circle class="chart-point" cx="'+x(pt.hour)+'" cy="'+y(pt.na)+'" r="3"/>').join('')+
    [0,6,12,18,24].map(h=>'<text text-anchor="middle" x="'+x(h)+'" y="217">'+h+(h===24?' j':'')+'</text>').join('')+
    '<circle data-chart-cursor class="chart-cursor" r="5"/></svg>'+
    '<ul class="chart-legend"><li>Prediksi Na</li><li>Target '+fmt(goal)+' mEq/L</li><li>'+bandLabel+'</li>'+(up?'<li>Batas peringatan +8 mEq/L</li>':'')+'</ul>'+
    '<label for="sodium-time" class="chart-control">Jam simulasi <output id="sodium-readout" for="sodium-time"></output></label>'+
    '<input id="sodium-time" type="range" min="0" max="24" step="1" value="24" aria-describedby="sodium-readout">'+
    '<table class="sodium-table"><caption>Prediksi pada interval pemeriksaan</caption>'+
    '<thead><tr><th scope="col">Jam</th><th scope="col">Na (mEq/L)</th><th scope="col">'+(up?'Kenaikan':'Penurunan')+' (mEq/L)</th></tr></thead><tbody>'+
    (up?points:points.slice(1)).map(pt=>'<tr><th scope="row">'+pt.hour+'</th><td>'+fmt(pt.na)+'</td><td>'+fmt(up?pt.na-na:na-pt.na)+'</td></tr>').join('')+'</tbody></table>';
  const slider=chart.querySelector('input');
  const cursor=chart.querySelector('[data-chart-cursor]');
  function updateCursor() {
    const hour=Number(slider.value);
    const value=predict(hour);
    cursor.setAttribute('cx',x(hour));
    cursor.setAttribute('cy',y(value));
    chart.querySelector('output').textContent='Jam '+hour+' · '+fmt(value)+' mEq/L';
  }
  slider.addEventListener('input',updateCursor);
  updateCursor();
  container.replaceChildren(chart);
}

export function sodiumFollowup() {
  return '<section><h2>Evaluasi dan monitoring</h2><ul class="sodium-followup">'+
    '<li><strong>Diabetes insipidus (DI).</strong> Bila hipernatremia disertai poliuria dan urine encer, periksa volume urine, osmolalitas urine dan serum, glukosa, fungsi ginjal, serta riwayat bedah hipofisis atau cedera otak. Poliuria &gt;3 L/hari dengan osmolalitas urine &lt;300 mOsm/kg mendukung kecurigaan DI pada dewasa. Pertimbangkan diuresis osmotik dan evaluasi respons desmopresin sesuai protokol.</li>'+
    '<li><strong>Kehilangan berkelanjutan.</strong> Catat urine, diare, drain, serta asupan enteral dan IV. Jika relevan, pertimbangkan kehilangan air bebas elektrolit dari urine berdasarkan volume, Na dan K urine. Estimasikan kehilangan insensibel dari kondisi pasien, termasuk demam dan takipnea. Komponen ini berada di luar model grafik.</li>'+
    '<li><strong>Pantau respons.</strong> Pertimbangkan Na serial setiap 2–4 jam pada fase awal koreksi aktif, lalu sesuaikan interval menurut stabilitas dan protokol. Pantau status neurologis, hemodinamik, diuresis, balance dan glukosa, terutama dengan D5W. Hitung ulang bila Na aktual menyimpang atau ada perubahan terapi atau kehilangan.</li></ul>'+
    '<a href="#c/na-serial">Hitung kecepatan koreksi aktual dari Na serial</a></section>';
}
