// Warung Senja — game logic: state, puzzle chain, dialogue, hotspots, inventory.
import { Art } from './art.js';
import { AudioEngine as Audio } from './audio.js';

const W = 1280, H = 720;

const ITEM_DEFS = {
  kunci: { name: 'Kunci Gudang', draw(ctx, x, y) {
    ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x - 8, y - 6, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y - 2); ctx.lineTo(x + 18, y + 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 12, y + 4); ctx.lineTo(x + 16, y + 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 17, y + 1); ctx.lineTo(x + 21, y + 7); ctx.stroke();
  } },
  resep: { name: 'Sobekan Resep', draw(ctx, x, y) {
    ctx.fillStyle = '#f5ecd2';
    ctx.beginPath(); ctx.moveTo(x - 14, y - 14); ctx.lineTo(x + 14, y - 14);
    ctx.lineTo(x + 12, y + 14); ctx.lineTo(x - 12, y + 14); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(x - 9, y + i * 8); ctx.lineTo(x + 9, y + i * 8); ctx.stroke();
    }
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.arc(x + 9, y - 9, 3, 0, Math.PI * 2); ctx.fill();
  } },
  kopi: { name: 'Kopi Panas', draw(ctx, x, y) {
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath(); ctx.arc(x, y + 4, 13, 0, Math.PI); ctx.fill();
    ctx.fillRect(x - 13, y + 4, 26, 4);
    ctx.fillStyle = '#4a2c14';
    ctx.beginPath(); ctx.ellipse(x, y + 4, 10, 3, 0, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x + 13, y + 4, 6, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(245,230,200,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - 4, y - 8); ctx.quadraticCurveTo(x - 8, y - 14, x - 4, y - 18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 4, y - 8); ctx.quadraticCurveTo(x + 8, y - 14, x + 4, y - 18); ctx.stroke();
  } },
  ikan: { name: 'Ikan Goreng', draw(ctx, x, y) {
    ctx.fillStyle = '#e8913a';
    ctx.beginPath(); ctx.ellipse(x, y, 16, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 14, y); ctx.lineTo(x + 26, y - 8); ctx.lineTo(x + 26, y + 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2a1a10';
    ctx.beginPath(); ctx.arc(x - 8, y - 2, 2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c96f1e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - 2, y - 6); ctx.lineTo(x - 2, y + 6); ctx.stroke();
  } },
  buku: { name: 'Buku Resep', draw(ctx, x, y) {
    ctx.fillStyle = '#7a3b1e';
    ctx.beginPath(); ctx.moveTo(x - 14, y - 14); ctx.lineTo(x + 14, y - 14); ctx.lineTo(x + 12, y + 14); ctx.lineTo(x - 12, y + 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d9a441';
    ctx.fillRect(x - 9, y - 14, 4, 28);
    ctx.fillStyle = '#f5d9a8';
    ctx.font = 'bold 9px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('RESEP', x + 3, y + 2);
    ctx.textAlign = 'left';
  } },
};

const BREW_ORDER = ['air', 'kopi', 'gula'];
const BREW_LABEL = { air: 'Air Panas', kopi: 'Kopi', gula: 'Gula' };
const COOK_ORDER = ['ayam', 'bumbu', 'santan'];
const COOK_LABEL = { ayam: 'Ayam', bumbu: 'Bumbu', santan: 'Santan' };

function initialState() {
  return {
    screen: 'title', // title | play | ending
    scene: 'warung', // warung | street
    flags: {},
    inventory: [],
    selected: null,
    dialogue: null, // {speaker, text}
    mode: null, // null | 'brew' | 'cook'
    modeStep: 0,
    paused: false,
    muted: false,
    bookHint: false,
    catAwake: false,
    startTime: 0,
    timeText: '0:00',
    elapsed: 0,
  };
}

export function createGame(canvas) {
  const ctx = canvas.getContext('2d');
  const state = initialState();
  let t = 0;
  let lastTs = 0;

  function objective() {
    const f = state.flags;
    if (!f.talked) return 'Tanya Bu Siti — ada apa di warung malam ini?';
    if (!f.page) return 'Cari buku resep di rak resep.';
    if (!f.key) return 'Cari kunci gudang di dalam warung.';
    if (!f.storage) return 'Buka gudang di belakang warung.';
    if (!f.kopi) return 'Buatkan kopi panas di kompor untuk Pak Dedi.';
    if (!f.dedi) return 'Bawa kopi panas ke Pak Dedi di jalan.';
    if (!f.book) return 'Ambil buku resep dari bawah gerobak Ibu Marni.';
    if (!f.cooked) return 'Bawa buku kembali ke Bu Siti, lalu masak soto bersama.';
    return 'Soto sudah matang — fajar menyingsing!';
  }

  function hintText() {
    const f = state.flags;
    if (!f.talked) return 'Bu Siti menunggu di balik meja kasir.';
    if (!f.page) return 'Rak resep ada di dinding kiri, penuh buku dan toples.';
    if (!f.key) return 'Kunci gudang disembunyikan di dekat beras.';
    if (!f.storage) return 'Pintu gudang ada di dinding belakang, bertuliskan GUDANG.';
    if (!f.kopi) return 'Di kompor: air dulu, baru kopi, baru gula. Urutannya penting.';
    if (!f.dedi) return 'Pak Dedi menunggu di jalan dengan motornya. Pilih kopi di inventaris, lalu klik dia.';
    if (!f.book) return 'Kopi si kucing menjaga buku di bawah gerobak. Kucing lapar suka ikan goreng.';
    if (!f.cooked) return 'Serahkan buku ke Bu Siti, lalu masak: ayam, bumbu, santan.';
    return 'Klik untuk main lagi.';
  }

  function say(speaker, text) { state.dialogue = { speaker, text }; }

  function addItem(id) {
    if (!state.inventory.includes(id)) state.inventory.push(id);
    Audio.pickup();
  }
  function removeItem(id) {
    state.inventory = state.inventory.filter(i => i !== id);
    if (state.selected === id) state.selected = null;
  }
  function has(id) { return state.inventory.includes(id); }

  function finish() {
    state.screen = 'ending';
    state.elapsed = (Date.now() - state.startTime) / 1000;
    const m = Math.floor(state.elapsed / 60);
    const s = Math.floor(state.elapsed % 60);
    state.timeText = `${m}:${String(s).padStart(2, '0')}`;
    Audio.crow();
    Audio.chime();
  }

  // ---------- hotspot actions ----------
  function useItemOn(item, target) {
    if (item === 'kopi' && target === 'dedi') {
      removeItem('kopi');
      state.flags.dedi = true;
      Audio.chime();
      say('Pak Dedi', 'Ahh... nikmat! Bukunya sudah kubawa ke Ibu Marni, katanya mau difotokopi. Tapi Kopi si kucing malah menyeretnya ke bawah gerobak. Coba lihat di sana.');
      return true;
    }
    if (item === 'ikan' && target === 'catStreet') {
      removeItem('ikan');
      state.flags.catFed = true;
      state.catAwake = true;
      Audio.chime();
      say('Kopi si kucing', 'Mrrp! (Kopi melahap ikan goreng itu dan pergi dengan puas. Buku resep tergeletak di bawah gerobak.)');
      return true;
    }
    if (item === 'kunci' && target === 'storage') {
      openStorage();
      return true;
    }
    if (item === 'buku' && target === 'siti') {
      removeItem('buku');
      say('Bu Siti', 'Buku Ibu! Ya Allah, terima kasih, Nak. Sekarang masak soto bersama Ibu — ayam, bumbu, santan. Urutannya jangan salah.');
      state.mode = 'cook';
      state.modeStep = 0;
      return true;
    }
    say('Rani', 'Itu tidak bisa dipakai di sini.');
    return true;
  }

  function openStorage() {
    state.flags.storage = true;
    state.flags.note = true;
    Audio.chime();
    say('Catatan di gudang', '"Pinjam dulu ya Bu, mau nyalin resep soto — Dedi." Pak Dedi! Dia pasti masih di jalan dengan motornya.');
  }

  function clickWarung(x, y) {
    const f = state.flags;
    const inRect = (r) => x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3];
    // brew/cook mode buttons are handled before hotspots
    if (state.mode) return clickMode(x, y);
    // jars for flavour (checked before Bu Siti — they overlap her hotspot)
    if (inRect([826, 320, 48, 100])) { say('Rani', 'Toples kopi — bubuknya harum, baru digiling kemarin.'); return; }
    if (inRect([886, 320, 48, 100])) { say('Rani', 'Gula aren. Manisnya pas untuk kopi Pak Dedi.'); return; }
    if (inRect([865, 245, 85, 70])) {
      if (!f.talked) {
        f.talked = true;
        say('Bu Siti', 'Rani, Nak... buku resep Ibu hilang! Besok festival, tanpa soto ayam kita, warung ini tak bisa buka. Tolong carikan, ya?');
      } else if (f.book && !f.cooked) {
        say('Bu Siti', 'Ayo masak soto bersama Ibu — ayam, bumbu, santan. Urutannya jangan salah.');
        state.mode = 'cook'; state.modeStep = 0;
      } else {
        say('Bu Siti', 'Rak resep, gudang, kompor... petunjuknya pasti ada di warung ini, Nak.');
      }
      return;
    }
    if (inRect([330, 110, 230, 200])) {
      if (!f.talked) { say('Rani', 'Mungkin tanya Bu Siti dulu, ada apa di warung malam ini.'); return; }
      if (!f.page) {
        f.page = true;
        state.bookHint = true;
        addItem('resep');
        say('Rani', 'Di rak ini... sobekan resep soto, dan gambar krayon: buku itu dibawa keluar lewat pintu belakang!');
      } else {
        say('Rani', 'Rak resep — buku-buku tua, toples rempah, dan debu empat puluh tahun.');
      }
      return;
    }
    if (inRect([340, 510, 210, 100])) {
      if (f.page && !f.key) {
        f.key = true;
        addItem('kunci');
        say('Rani', 'Di dalam karung beras — kunci gudang! Pasti ada yang menyembunyikan sesuatu di belakang.');
      } else if (!f.page) {
        say('Rani', 'Karung-karung beras. Berat, berdebu, dan tidak ada yang aneh... untuk sekarang.');
      } else {
        say('Rani', 'Beras untuk esok pagi. Festival butuh banyak nasi.');
      }
      return;
    }
    if (inRect([590, 150, 110, 280])) {
      if (!f.key) {
        Audio.knock();
        say('Rani', 'Pintu gudang terkunci. Kuncinya pasti ada di sekitar sini.');
      } else if (!f.storage) {
        openStorage();
      } else {
        say('Rani', 'Gudang — gelap, dingin, dan sekarang kosong. Hanya bau kayu dan kapur barus.');
      }
      return;
    }
    if (inRect([70, 360, 230, 170])) {
      if (!f.talked) { say('Rani', 'Kompor menyala, panci mengepul. Tapi dulu, tanya Bu Siti ada apa.'); return; }
      if (!f.kopi) {
        state.mode = 'brew'; state.modeStep = 0;
        say('Rani', 'Untuk kopi panas: air dulu, baru kopi, baru gula. Klik bahan dengan urutan yang benar.');
      } else if (!f.fish) {
        f.fish = true;
        addItem('ikan');
        Audio.sizzle();
        say('Rani', 'Ikan goreng di wajan sudah matang — ambil untuk Kopi si kucing.');
      } else {
        say('Rani', 'Kompor menyala tenang. Soto nanti dimasak di sini.');
      }
      return;
    }
    if (inRect([390, 460, 100, 60])) {
      say('Kopi si kucing', 'Mrrp... (Kopi tidur di atas karung beras, ekornya bergerak pelan. Dia tidak tahu apa-apa soal buku.)');
      return;
    }
    if (inRect([1110, 120, 140, 400])) {
      if (!f.storage) {
        say('Rani', 'Tunggu dulu — cari petunjuk di dalam warung sebelum keluar.');
      } else {
        state.scene = 'street';
        Audio.startCrickets();
        say('Rani', 'Jalan kampung di malam hari. Lampu gantung, suara jangkrik, dan bau gorengan dari gerobak Ibu Marni.');
      }
      return;
    }
  }

  function clickStreet(x, y) {
    const f = state.flags;
    const inRect = (r) => x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3];
    // back to warung sign (top-right, clear of the objective bar)
    if (inRect([1110, 16, 150, 44])) { state.scene = 'warung'; state.dialogue = null; return; }
    if (inRect([280, 380, 220, 200])) {
      if (!f.note) {
        say('Pak Dedi', 'Eh, Rani! Lagi buru-buru, antar pesanan. Nanti ngobrol ya.');
      } else if (!f.kopi) {
        say('Pak Dedi', 'Bukunya? Iya, aku pinjam... tapi tenggorokanku kering betul. Bikinin kopi panas dulu, baru cerita.');
      } else if (f.kopi && has('kopi')) {
        say('Pak Dedi', 'Kopi panas? Wah, kamu memang cucu Bu Siti. Sini... (Pilih kopi di inventaris, lalu klik aku.)');
      } else if (f.dedi) {
        say('Pak Dedi', 'Bukunya di bawah gerobak Ibu Marni. Kopi si kucing yang menyeret ke sana.');
      } else {
        say('Pak Dedi', 'Kopi panas dulu, Nak. Tenggorokan ini sudah seperti jalan berdebu.');
      }
      return;
    }
    if (inRect([740, 360, 220, 240])) {
      if (!f.dedi) {
        say('Rani', 'Gerobaknya Ibu Marni... ada yang bergerak-gerak di bawahnya.');
      } else if (f.catFed && !f.book) {
        f.book = true;
        addItem('buku');
        say('Rani', 'Buku resepnya! Masih hangat, baunya seperti kunyit dan kenangan. Bawa kembali ke Bu Siti.');
      } else if (!f.book) {
        say('Rani', 'Di bawah gerobak — buku resep! Tapi Kopi si kucing menjaganya dengan galak.');
      } else {
        say('Rani', 'Gerobak Ibu Marni, tempat gorengan paling laris di kampung.');
      }
      return;
    }
    if (inRect([750, 570, 110, 60])) {
      if (f.dedi && !f.book) {
        say('Kopi si kucing', 'Mrrp... (Kopi menjaga buku itu. Perutnya berbunyi keras. Dia lapar.)');
      } else {
        say('Kopi si kucing', 'Mrrp. (Kopi menggosokkan kepalanya ke kakimu.)');
      }
      return;
    }
    if (inRect([1010, 380, 120, 200])) {
      if (f.dedi) {
        say('Ibu Marni', 'Bukunya di bawah gerobak, Nak. Kopi yang menyeret ke sana. Dia lapar — kasih ikan goreng saja, pasti minggir.');
      } else {
        say('Ibu Marni', 'Malam, Nak Rani. Festival besok ramai sekali, ya?');
      }
      return;
    }
    if (inRect([90, 350, 300, 170])) {
      say('Rani', 'Panggung festival hampir jadi. Besok pagi, seluruh kampung berkumpul di sini.');
      return;
    }
  }

  function clickMode(x, y) {
    const order = state.mode === 'brew' ? BREW_ORDER : COOK_ORDER;
    const labels = state.mode === 'brew' ? BREW_LABEL : COOK_LABEL;
    const expected = order[state.modeStep];
    for (let i = 0; i < 3; i++) {
      const bx = 440 + i * 140;
      if (x >= bx && x <= bx + 120 && y >= 560 && y <= 612) {
        const picked = order[i];
        if (picked === expected) {
          state.modeStep++;
          Audio.pickup();
          if (state.modeStep >= 3) {
            if (state.mode === 'brew') {
              state.flags.kopi = true;
              addItem('kopi');
              Audio.sizzle();
              say('Rani', 'Kopi panas sudah jadi — harumnya memenuhi warung. Pak Dedi pasti senang.');
            } else {
              state.flags.cooked = true;
              Audio.chime();
              finish();
            }
            state.mode = null;
            state.modeStep = 0;
          } else {
            // No dialogue here on purpose: the button itself turns teal with a
            // check mark, and a dialogue would cover the buttons and eat the
            // next click. The next ingredient name is on the panel title.
          }
        } else {
          state.modeStep = 0;
          say('Rani', state.mode === 'brew'
            ? 'Urutan salah — air dulu, baru kopi, baru gula. Coba lagi dari awal.'
            : 'Urutan salah — ayam, bumbu, lalu santan. Coba lagi dari awal.');
        }
        return;
      }
    }
    // clicking elsewhere in mode just closes the dialogue, mode stays
  }

  // ---------- input ----------
  function click(x, y) {
    if (state.paused) { state.paused = false; return; }
    if (state.screen === 'title') {
      if (x >= 490 && x <= 790 && y >= 506 && y <= 574) {
        Audio.ensure();
        Audio.startMusic();
        state.screen = 'play';
        state.startTime = Date.now();
        say('Bu Siti', 'Rani, Nak... buku resep Ibu hilang! Besok festival, tanpa soto ayam kita, warung ini tak bisa buka.');
        state.flags.talked = true;
      }
      return;
    }
    if (state.screen === 'ending') {
      Object.assign(state, initialState());
      return;
    }
    if (state.dialogue) { state.dialogue = null; return; }
    if (state.selected) {
      const target = hitTarget(x, y);
      if (target) { useItemOn(state.selected, target); state.selected = null; return; }
      state.selected = null;
    }
    // inventory clicks
    const inv = inventorySlot(x, y);
    if (inv) {
      state.selected = state.selected === inv ? null : inv;
      return;
    }
    if (state.scene === 'warung') clickWarung(x, y);
    else clickStreet(x, y);
  }

  function hitTarget(x, y) {
    const inRect = (r) => x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3];
    if (state.scene === 'warung') {
      if (inRect([590, 150, 110, 280])) return 'storage';
      if (inRect([865, 245, 85, 70])) return 'siti';
    } else {
      if (inRect([280, 380, 220, 200])) return 'dedi';
      if (inRect([750, 570, 110, 60])) return 'catStreet';
    }
    return null;
  }

  function inventorySlot(x, y) {
    if (y < 648 || y > 708) return null;
    const startX = 470;
    for (let i = 0; i < state.inventory.length; i++) {
      const sx = startX + i * 68;
      if (x >= sx && x <= sx + 60) return state.inventory[i];
    }
    return null;
  }

  function key(k) {
    if (k === 'Escape') {
      if (state.screen === 'play') state.paused = !state.paused;
      return;
    }
    if (k === 'm' || k === 'M') {
      Audio.ensure();
      state.muted = Audio.toggleMute();
      return;
    }
    if (k === 'h' || k === 'H') {
      if (state.screen === 'play') say('Petunjuk', hintText());
    }
  }

  // ---------- draw ----------
  function drawDialogue() {
    if (!state.dialogue) return;
    ctx.fillStyle = 'rgba(20,10,4,0.88)';
    rr2(60, 500, 1160, 116, 14);
    ctx.fill();
    ctx.strokeStyle = '#ffdf9e'; ctx.lineWidth = 2;
    rr2(60, 500, 1160, 116, 14);
    ctx.stroke();
    ctx.fillStyle = '#f7b267';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText(state.dialogue.speaker, 88, 534);
    ctx.fillStyle = '#f5e6c8';
    ctx.font = '21px Georgia, serif';
    wrapText(state.dialogue.text, 88, 566, 1100, 26);
    ctx.fillStyle = '#c98d5f';
    ctx.font = 'italic 14px Georgia, serif';
    ctx.fillText('klik untuk lanjut ▸', 1080, 600);
  }

  function rr2(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapText(text, x, y, maxW, lh) {
    const words = text.split(' ');
    let line = '';
    let yy = y;
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, yy);
        line = w;
        yy += lh;
      } else line = test;
    }
    ctx.fillText(line, x, yy);
  }

  function drawInventory() {
    ctx.fillStyle = 'rgba(20,10,4,0.85)';
    ctx.fillRect(0, 640, W, 80);
    ctx.strokeStyle = '#5d3a17'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 640); ctx.lineTo(W, 640); ctx.stroke();
    ctx.fillStyle = '#c98d5f';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText('TAS RANI', 60, 684);
    const startX = 470;
    for (let i = 0; i < 5; i++) {
      const sx = startX + i * 68;
      ctx.fillStyle = state.selected === state.inventory[i] ? 'rgba(255,180,80,0.35)' : 'rgba(255,240,200,0.08)';
      rr2(sx, 648, 60, 60, 8); ctx.fill();
      ctx.strokeStyle = state.selected === state.inventory[i] ? '#ffb347' : '#7a4a22';
      ctx.lineWidth = 2;
      rr2(sx, 648, 60, 60, 8); ctx.stroke();
      const id = state.inventory[i];
      if (id) {
        ITEM_DEFS[id].draw(ctx, sx + 30, 672);
        ctx.fillStyle = '#f5d9a8';
        ctx.font = '9px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(ITEM_DEFS[id].name, sx + 30, 704);
        ctx.textAlign = 'left';
      }
    }
    ctx.fillStyle = '#c98d5f';
    ctx.font = 'italic 13px Georgia, serif';
    ctx.fillText('Pilih benda, lalu klik tujuannya.', 900, 684);
  }

  function drawObjective() {
    ctx.fillStyle = 'rgba(20,10,4,0.72)';
    rr2(20, 16, 560, 40, 10); ctx.fill();
    ctx.fillStyle = '#ffdf9e';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText('◎ ' + objective(), 36, 42);
    if (state.muted) {
      ctx.fillStyle = '#f5d9a8';
      ctx.font = '14px Georgia, serif';
      ctx.fillText('🔇 suara mati (M)', 1180, 42);
    }
  }

  function drawModeButtons() {
    const order = state.mode === 'brew' ? BREW_ORDER : COOK_ORDER;
    const labels = state.mode === 'brew' ? BREW_LABEL : COOK_LABEL;
    const next = labels[order[state.modeStep]];
    const title = state.mode === 'brew'
      ? `Seduh kopi — selanjutnya: ${next}`
      : `Masak soto — selanjutnya: ${next}`;
    ctx.fillStyle = 'rgba(20,10,4,0.8)';
    rr2(400, 520, 480, 100, 12); ctx.fill();
    ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 2;
    rr2(400, 520, 480, 100, 12); ctx.stroke();
    ctx.fillStyle = '#ffdf9e';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 640, 544);
    for (let i = 0; i < 3; i++) {
      const bx = 440 + i * 140;
      const done = i < state.modeStep;
      ctx.fillStyle = done ? '#2f6f6a' : '#c0392b';
      rr2(bx, 560, 120, 52, 10); ctx.fill();
      ctx.strokeStyle = '#ffdf9e'; ctx.lineWidth = 1.5;
      rr2(bx, 560, 120, 52, 10); ctx.stroke();
      ctx.fillStyle = '#fff3d6';
      ctx.font = 'bold 17px Georgia, serif';
      ctx.fillText((done ? '✓ ' : '') + labels[order[i]], bx + 60, 592);
    }
    ctx.textAlign = 'left';
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    if (state.screen === 'title') { Art.drawTitle(ctx, t); return; }
    if (state.screen === 'ending') { Art.drawEnding(ctx, state, t); return; }
    if (state.scene === 'warung') Art.drawWarung(ctx, state, t);
    else Art.drawStreet(ctx, state, t);
    if (state.scene === 'street') {
      ctx.fillStyle = 'rgba(20,10,4,0.8)';
      rr2(1110, 16, 150, 44, 10); ctx.fill();
      ctx.strokeStyle = '#ffdf9e'; ctx.lineWidth = 1.5;
      rr2(1110, 16, 150, 44, 10); ctx.stroke();
      ctx.fillStyle = '#ffdf9e';
      ctx.font = 'bold 16px Georgia, serif';
      ctx.fillText('← WARUNG', 1128, 44);
    }
    drawObjective();
    if (state.mode) drawModeButtons();
    drawDialogue();
    drawInventory();
    if (state.paused) {
      ctx.fillStyle = 'rgba(10,5,2,0.72)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ffdf9e';
      ctx.font = 'bold 48px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('Jeda', 640, 340);
      ctx.font = '20px Georgia, serif';
      ctx.fillText('Klik di mana saja untuk lanjut', 640, 390);
      ctx.textAlign = 'left';
    }
  }

  function frame(ts) {
    t = ts / 1000;
    if (state.screen === 'play' && !state.paused) {
      state.elapsed = state.startTime ? (Date.now() - state.startTime) / 1000 : 0;
    }
    draw();
    lastTs = ts;
    requestAnimationFrame(frame);
  }

  return {
    state,
    start() { requestAnimationFrame(frame); },
    click, key,
    // used by shots.js to force deterministic states for screenshots
    setState(patch) { Object.assign(state, patch); },
    setFlags(patch) { Object.assign(state.flags, patch); },
  };
}
