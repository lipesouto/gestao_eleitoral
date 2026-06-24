import { useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';

import { Spacing } from '@/constants/theme';

export type MapaKind = 'liderado' | 'lider';

export type MapaPonto = {
  nome: string;
  municipio: string | null;
  cep: string | null;
  lat: number | null;
  lng: number | null;
  lider_nome?: string | null;
  endereco?: string | null;
  total_liderados?: number;
};

type Props = {
  pontos: MapaPonto[];
  kind: MapaKind;
  loading?: boolean;
};

type DoneMsg = { type: 'done'; placed: number; missing: number; total: number };

/**
 * Mapa via WebView + Leaflet — porta 1:1 das telas mapa_liderados.php / mapa.php do site:
 * tiles CartoDB dark, marcadores/popups equivalentes e a MESMA lógica de geocodificação
 * (lat/lng resolvidos no servidor pela base RJ; o que faltar é geocodificado por CEP na
 * AwesomeAPI, com cache em sessionStorage). Não usa Google Maps (sem chave/billing).
 */
export function LeafletMap({ pontos, kind, loading }: Props) {
  const [status, setStatus] = useState<DoneMsg | null>(null);
  const html = useMemo(() => buildHtml(pontos, kind), [pontos, kind]);

  if (loading) {
    return (
      <View style={[styles.fill, styles.center, styles.green]}>
        <ActivityIndicator color="#D0E332" />
        <Text style={styles.loadingText}>Carregando…</Text>
      </View>
    );
  }

  return (
    <View style={styles.fill}>
      <WebView
        originWhitelist={['*']}
        source={{ html }}
        style={styles.fill}
        domStorageEnabled
        javaScriptEnabled
        startInLoadingState
        renderLoading={() => (
          <View style={[styles.fill, styles.center, styles.green]}>
            <ActivityIndicator color="#D0E332" />
          </View>
        )}
        onMessage={(e) => {
          try {
            const m = JSON.parse(e.nativeEvent.data) as DoneMsg;
            if (m?.type === 'done') setStatus(m);
          } catch {
            // mensagem inesperada — ignora
          }
        }}
      />
      {status && (
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            {status.placed} no mapa
            {status.missing > 0 ? ` · ${status.missing} sem localização` : ''}
          </Text>
        </View>
      )}
    </View>
  );
}

function buildHtml(pontos: MapaPonto[], kind: MapaKind): string {
  // Escapa "<" para não fechar a tag <script> caso algum nome contenha markup.
  const data = JSON.stringify(pontos).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no"/>
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<style>
  html,body,#map{height:100%;margin:0;background:#0D6343}
  #map{width:100%}
  .ov{position:absolute;inset:0;z-index:1000;background:rgba(13,99,67,.92);display:flex;
      flex-direction:column;align-items:center;justify-content:center;color:#D0E332;
      font-family:-apple-system,Roboto,sans-serif;gap:12px;text-align:center;padding:24px}
  .spin{width:38px;height:38px;border:3px solid rgba(208,227,50,.3);border-top-color:#D0E332;
        border-radius:50%;animation:r 1s linear infinite}
  @keyframes r{to{transform:rotate(360deg)}}
  .leaflet-popup-content{font-family:-apple-system,Roboto,sans-serif;font-size:13px;line-height:1.35}
</style>
</head>
<body>
<div id="map"></div>
<div id="ov" class="ov"><div class="spin"></div><div>Carregando pontos…</div></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
  const PONTOS = ${data};
  const KIND = '${kind}';

  function post(m){ try{ window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify(m)); }catch(e){} }
  function esc(s){ return String(s==null?'':s).replace(/[&<>]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;'}[c];}); }

  const map = L.map('map',{zoomControl:true}).setView([-22.9,-43.2],8);
  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',{
    subdomains:'abcd', maxZoom:20,
    attribution:'&copy; OpenStreetMap &copy; CARTO'
  }).addTo(map);

  const limeIcon = L.divIcon({className:'',iconSize:[18,18],iconAnchor:[9,9],
    html:"<div style='background:#D0E332;width:14px;height:14px;border-radius:50%;border:2px solid #094A31;box-shadow:0 0 8px #E3F545'></div>"});
  const redPin = L.divIcon({className:'',iconSize:[28,34],iconAnchor:[14,34],popupAnchor:[0,-30],
    html:"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 384 512' width='28' height='34'><path fill='#ef4444' stroke='#fff' stroke-width='12' d='M172.3 501.7C27 291 0 269.4 0 192 0 86 86 0 192 0s192 86 192 192c0 77.4-27 99-172.3 309.7-9.5 13.8-29.9 13.8-39.5 0zM192 272c44.2 0 80-35.8 80-80s-35.8-80-80-80-80 35.8-80 80 35.8 80 80 80z'/></svg>"});
  const icon = KIND==='lider' ? redPin : limeIcon;

  function popupHtml(p){
    if(KIND==='lider'){
      var mun = p.municipio ? '<br><span style="color:#888;font-size:11px">'+esc(p.municipio)+'</span>' : '';
      return '&#11088; <b>'+esc(p.nome)+'</b><br><span style="color:#ef4444">Liderados: <b>'+(p.total_liderados||0)+'</b></span>'+mun;
    }
    var sub = (p.endereco||p.municipio) ? '<br><span style="color:#888;font-size:11px">'+esc(p.endereco||p.municipio)+'</span>' : '';
    return '<b>'+esc(p.nome)+'</b><br><span style="color:#0D6343">Líder: '+esc(p.lider_nome||'N/A')+'</span>'+sub;
  }

  async function geocodeCep(cep){
    var raw = String(cep||'').replace(/\\D/g,'');
    if(raw.length!==8) return null;
    var key='cepll_'+raw;
    try{ var c=sessionStorage.getItem(key); if(c){ var o=JSON.parse(c); return (o&&o.lat)?o:null; } }catch(e){}
    try{
      var res=await fetch('https://cep.awesomeapi.com.br/json/'+raw);
      if(res.ok){ var d=await res.json();
        if(d&&d.lat&&d.lng){ var r={lat:parseFloat(d.lat),lng:parseFloat(d.lng)};
          try{ sessionStorage.setItem(key,JSON.stringify(r)); }catch(e){} return r; } }
    }catch(e){}
    try{ sessionStorage.setItem(key,JSON.stringify({lat:null,lng:null})); }catch(e){}
    return null;
  }

  function fit(b){ if(b.isValid()) map.fitBounds(b,{padding:[40,40],maxZoom:14}); }

  async function run(){
    var bounds=L.latLngBounds(), placed=0, missing=0, pend=[];
    // 1) coloca quem já tem coordenada (rápido) e esconde o overlay
    for(var i=0;i<PONTOS.length;i++){ var p=PONTOS[i];
      var lat=(p.lat!=null)?Number(p.lat):null, lng=(p.lng!=null)?Number(p.lng):null;
      if(lat==null||lng==null){ pend.push(p); continue; }
      L.marker([lat,lng],{icon:icon}).addTo(map).bindPopup(popupHtml(p));
      bounds.extend([lat,lng]); placed++;
    }
    document.getElementById('ov').style.display='none';
    fit(bounds);
    // 2) geocodifica os faltantes por CEP (sequencial, igual ao site)
    for(var j=0;j<pend.length;j++){ var q=pend[j], o=await geocodeCep(q.cep);
      if(o&&o.lat&&o.lng){ L.marker([o.lat,o.lng],{icon:icon}).addTo(map).bindPopup(popupHtml(q));
        bounds.extend([o.lat,o.lng]); placed++; if(placed%25===0) fit(bounds); }
      else { missing++; }
    }
    fit(bounds);
    post({type:'done',placed:placed,missing:missing,total:PONTOS.length});
  }

  if(PONTOS.length===0){
    document.getElementById('ov').innerHTML='<div>Nenhum ponto para exibir.</div>';
    post({type:'done',placed:0,missing:0,total:0});
  } else { run(); }
</script>
</body>
</html>`;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center', gap: Spacing.two },
  green: { backgroundColor: '#0D6343' },
  loadingText: { color: '#D0E332', fontSize: 14 },
  footer: {
    position: 'absolute',
    left: Spacing.three,
    bottom: Spacing.three,
    backgroundColor: 'rgba(13,99,67,0.92)',
    borderRadius: 999,
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.three,
  },
  footerText: { color: '#D0E332', fontSize: 12, fontWeight: '700' },
});
