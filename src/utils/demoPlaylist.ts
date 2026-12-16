import { EpgListing, PlaylistAccount, PlaylistLibraryData } from '../types/iptv';

export const DEMO_PLAYLIST_ID = 'coyb-public-demo';

export function buildPublicDemoPlaylist(): {
  account: PlaylistAccount;
  library: PlaylistLibraryData;
} {
  const liveChannels = [
    {
      id: 'demo-live-1',
      num: 1,
      name: 'Mux 4K Broadcast Test',
      streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
      categoryId: 'demo-cat-broadcast',
      categoryName: 'Broadcast Feeds',
      epgChannelId: 'mux-test',
    },
    {
      id: 'demo-live-2',
      num: 2,
      name: 'Tears of Steel Live HLS',
      streamUrl: 'https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8',
      categoryId: 'demo-cat-cinema',
      categoryName: 'Open Cinema',
      epgChannelId: 'tos-hls',
    },
    {
      id: 'demo-live-3',
      num: 3,
      name: 'Apple BipBop Reference',
      streamUrl: 'https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8',
      categoryId: 'demo-cat-broadcast',
      categoryName: 'Broadcast Feeds',
      epgChannelId: 'bipbop-ref',
    },
    {
      id: 'demo-live-4',
      num: 4,
      name: 'Apple 4K HEVC Showcase',
      streamUrl: 'https://devstreaming-cdn.apple.com/videos/streaming/examples/adv_dv_atmos/main.m3u8',
      categoryId: 'demo-cat-broadcast',
      categoryName: 'Broadcast Feeds',
      epgChannelId: 'apple-4k',
    },
  ];

  const movies = [
    {
      id: 'demo-vod-1',
      name: 'Tears of Steel',
      streamUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
      poster: '/src/assets/images/demo_poster_scifi_1797039297809.jpg',
      categoryId: 'demo-vod-scifi',
      categoryName: 'Sci-Fi & Action',
      rating: '8.4',
      year: '2012',
      duration: '12m',
      genre: 'Sci-Fi · Short Film',
      director: 'Ian Hubert',
      cast: 'Derek de Lint, Sergio Hasselbaink, Rogier Schippers',
      youtubeTrailer: 'R6MlUcmOul8',
      plot: 'In a near-future Amsterdam, a group of warriors and scientists gather at the Oude Kerk to stage a desperate technological experiment against towering biomechanical forces.',
    },
    {
      id: 'demo-vod-2',
      name: 'Big Buck Bunny',
      streamUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
      poster: '/src/assets/images/demo_poster_animated_1797039300071.jpg',
      categoryId: 'demo-vod-anim',
      categoryName: 'Animation',
      rating: '8.1',
      year: '2008',
      duration: '10m',
      genre: 'Animation · Comedy',
      director: 'Sacha Goedegebure',
      cast: 'Blender Institute',
      youtubeTrailer: 'aqz-KE-bpKQ',
      plot: 'A gentle giant rabbit living in a sunlit alpine meadow faces off against a trio of mischievous forest rodents after they ruin his peaceful morning.',
    },
    {
      id: 'demo-vod-3',
      name: 'Sintel',
      streamUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
      poster: '/src/assets/images/demo_poster_fantasy_1797039299219.jpg',
      categoryId: 'demo-vod-fantasy',
      categoryName: 'Fantasy',
      rating: '8.7',
      year: '2010',
      duration: '15m',
      genre: 'Fantasy · Adventure',
      director: 'Colin Levy',
      cast: 'Halina Reijn, Thom Hoffman',
      youtubeTrailer: 'eRsGyueVLvQ',
      plot: 'A lone wanderer crosses treacherous mountain peaks and ancient ruins in search of a young dragon she once befriended in the city of Ishtar.',
    },
  ];

  const series = [
    {
      id: 'demo-series-1',
      name: 'Blender Open Film Anthology',
      cover: '/src/assets/images/demo_poster_scifi_1797039297809.jpg',
      categoryId: 'demo-series-open',
      categoryName: 'Open Cinema Originals',
      rating: '8.6',
      year: '2008–2012',
      genre: 'Sci-Fi · Fantasy · Animation',
      cast: 'Blender Foundation',
      youtubeTrailer: 'R6MlUcmOul8',
      plot: 'Landmark open-source cinema productions showcasing cutting-edge visual effects, character animation, and storytelling.',
      seasons: {
        '1': [
          {
            id: 'demo-ep-1',
            episodeNum: 1,
            seasonNum: 1,
            title: 'Episode 1: Big Buck Bunny',
            streamUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
            duration: '10m',
            poster: '/src/assets/images/demo_poster_animated_1797039300071.jpg',
            plot: 'A peaceful woodland giant defends his meadow from three forest bullies.',
          },
          {
            id: 'demo-ep-2',
            episodeNum: 2,
            seasonNum: 1,
            title: 'Episode 2: Sintel',
            streamUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
            duration: '15m',
            poster: '/src/assets/images/demo_poster_fantasy_1797039299219.jpg',
            plot: 'A young traveler journeys across frozen peaks to reunite with Scales.',
          },
          {
            id: 'demo-ep-3',
            episodeNum: 3,
            seasonNum: 1,
            title: 'Episode 3: Tears of Steel',
            streamUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
            duration: '12m',
            poster: '/src/assets/images/demo_poster_scifi_1797039297809.jpg',
            plot: 'Scientists in futuristic Amsterdam attempt to rewrite a critical memory.',
          },
        ],
      },
    },
  ];

  const library: PlaylistLibraryData = {
    playlistId: DEMO_PLAYLIST_ID,
    liveCategories: [
      { id: 'demo-cat-broadcast', name: 'Broadcast Feeds', type: 'live', count: 3 },
      { id: 'demo-cat-cinema', name: 'Open Cinema', type: 'live', count: 1 },
    ],
    liveChannels,
    movieCategories: [
      { id: 'demo-vod-scifi', name: 'Sci-Fi & Action', type: 'movie', count: 1 },
      { id: 'demo-vod-anim', name: 'Animation', type: 'movie', count: 1 },
      { id: 'demo-vod-fantasy', name: 'Fantasy', type: 'movie', count: 1 },
    ],
    movies,
    seriesCategories: [
      { id: 'demo-series-open', name: 'Open Cinema Originals', type: 'series', count: 1 },
    ],
    series,
  };

  const account: PlaylistAccount = {
    id: DEMO_PLAYLIST_ID,
    name: 'Open Public Streams',
    type: 'demo',
    addedAt: Date.now(),
    lastSyncedAt: Date.now(),
    counts: {
      live: liveChannels.length,
      movies: movies.length,
      series: series.length,
    },
  };

  return { account, library };
}

const DEMO_EPG_SHOWS: Record<string, Array<{ title: string; desc: string }>> = {
  'demo-live-1': [
    { title: 'Mux 4K Adaptive Bitrate Feed', desc: 'Continuous multi-bitrate HLS broadcast showcase.' },
    { title: 'Ultra-HD Mastering Showcase', desc: 'Live adaptive streaming diagnostics and reference video.' },
    { title: 'Nightly Broadcast Reference Loop', desc: 'High-frame-rate encoding and playback feed.' },
    { title: 'Early Morning Stream Check', desc: 'Continuous open-standard HLS reference stream.' },
  ],
  'demo-live-2': [
    { title: 'Tears of Steel — Feature Stream', desc: 'Blender Foundation sci-fi cinema stream in adaptive HLS.' },
    { title: 'Open Cinema Behind the Scenes', desc: 'VFX breakdowns and studio camera reels.' },
    { title: 'Sci-Fi Short Anthology', desc: 'Curated open-source science fiction shorts.' },
    { title: 'Late Night Open Film Showcase', desc: 'Independent digital cinema broadcast.' },
  ],
  'demo-live-3': [
    { title: 'BipBop Audio/Video Sync Feed', desc: 'Reference HLS fMP4 broadcast stream.' },
    { title: 'Multi-Track Audio Test Hour', desc: 'Adaptive bitrate switching demonstration.' },
    { title: 'Live Studio Signal Block', desc: 'Continuous low-latency transport feed.' },
    { title: 'Morning Signal Calibration', desc: 'Standard fMP4 HLS reference program.' },
  ],
  'demo-live-4': [
    { title: '4K Dolby Vision & Atmos Showcase', desc: 'High-dynamic-range broadcast demonstration.' },
    { title: 'Cinema Soundstage Feature', desc: 'Spatial audio and ultra-HD picture showcase.' },
    { title: 'Evening HDR Highlights', desc: 'Reference mastering showcase.' },
    { title: 'Overnight 4K Showcase', desc: 'Continuous ultra-HD broadcast test.' },
  ],
};

// Generates a live up-to-date schedule anchored to the user's current local hour
export function getDemoChannelEpg(channelId: string): EpgListing[] {
  const shows = DEMO_EPG_SHOWS[channelId] || DEMO_EPG_SHOWS['demo-live-1'];
  const now = new Date();
  const baseHourMs = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    now.getHours(),
    0,
    0,
    0
  ).getTime();

  return shows.map((s, idx) => {
    const startSec = Math.floor((baseHourMs + idx * 3600_000) / 1000);
    const stopSec = startSec + 3600;
    return {
      id: `${channelId}-epg-${startSec}`,
      title: s.title,
      description: s.desc,
      start: new Date(startSec * 1000).toISOString(),
      end: new Date(stopSec * 1000).toISOString(),
      startTimestamp: startSec,
      stopTimestamp: stopSec,
    };
  });
}
