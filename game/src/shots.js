// Warung Senja — deterministic screenshot states.
// ?shot=start   → title screen (the cover)
// ?shot=play    → warung interior, mid-game, dialogue + 2 inventory items
// ?shot=dialogue → village street, Pak Dedi dialogue + 2 inventory items
// ?shot=end     → dawn festival ending screen
export function applyShot(game, shot) {
  const s = game.state;
  if (shot === 'play') {
    game.setState({
      screen: 'play',
      scene: 'warung',
      inventory: ['kunci', 'resep'],
      dialogue: {
        speaker: 'Bu Siti',
        text: 'Cari di rak resep, Nak. Buku itu terakhir Ibu taruh di sana, di antara buku-buku tua dan toples rempah.',
      },
    });
    game.setFlags({ talked: true, page: true, key: true });
  } else if (shot === 'dialogue') {
    game.setState({
      screen: 'play',
      scene: 'street',
      inventory: ['kopi', 'ikan'],
      dialogue: {
        speaker: 'Pak Dedi',
        text: 'Bukunya? Iya, aku pinjam... tapi tenggorokanku kering betul. Bikinin kopi panas dulu, baru cerita.',
      },
    });
    game.setFlags({ talked: true, page: true, key: true, storage: true, note: true, kopi: true });
  } else if (shot === 'end') {
    game.setState({
      screen: 'ending',
      scene: 'warung',
      timeText: '4:37',
      elapsed: 277,
    });
  }
  // 'start' (or anything else) leaves the title screen untouched.
}
