import Movie from '../models/Movie.js';
import Cinema from '../models/Cinema.js';
import Screen from '../models/Screen.js';
import Show from '../models/Show.js';
import SyncLog from '../models/SyncLog.js';

const SOURCE_BASE = 'https://seats.movie';
const SOURCE_URL = 'https://seats.movie/chennai';
const SNAPSHOT_DATE = '2026-12-18';

/**
 * Initial dated reference snapshot of 22 Chennai titles.
 * Clearly flagged as a dated snapshot (not guaranteed live availability or showtimes).
 */
export const DATED_CHENNAI_SNAPSHOT = [
  {
    externalId: 'ET00439706',
    title: 'Avengers: Doomsday',
    genres: ['Action', 'Adventure', 'Fantasy', 'Sci-Fi'],
    languages: ['English', 'Tamil', 'Hindi', 'Telugu'],
    certification: 'UA13+',
    duration: 151,
    popularityLabel: '1.6M+ Likes',
    popularityScore: 99,
    rating: 9.1,
    featured: true,
    formats: ['2D', '3D', 'IMAX'],
    fallbackPoster: '/images/posters/avengers-doomsday.svg',
    backdrop: '/images/backdrops/avengers-doomsday.svg',
    sourceUrl: 'https://seats.movie/chennai/movies/avengers-doomsday-et00439706',
    trailer: 'https://www.youtube.com/embed/irVNGjRFZGk',
    trailerSource: 'seats.movie public listing',
    trailerVerified: true,
  },
  {
    externalId: 'ET00491771',
    title: 'Dune: Part Three',
    genres: ['Action', 'Adventure', 'Drama'],
    languages: ['English', 'Tamil', 'Hindi'],
    certification: 'UA16+',
    duration: 162,
    popularityLabel: '187K+ Likes',
    popularityScore: 96,
    rating: 9.0,
    featured: true,
    formats: ['2D', 'IMAX'],
    fallbackPoster: '/images/posters/dune-part-three.svg',
    backdrop: '/images/backdrops/dune-part-three.svg',
    sourceUrl: 'https://seats.movie/chennai/movies/dune-part-three-et00491771',
  },
  {
    externalId: 'ET00526464',
    title: 'Love Bite',
    genres: ['Comedy', 'Fantasy', 'Horror'],
    languages: ['Tamil', 'English'],
    certification: 'UA16+',
    duration: 132,
    popularityLabel: '16.8K+ Likes',
    popularityScore: 84,
    rating: 7.9,
    formats: ['2D'],
    fallbackPoster: '/images/posters/love-bite.svg',
    backdrop: '/images/backdrops/love-bite.svg',
    sourceUrl: 'https://seats.movie/chennai/movies/love-bite-et00526464',
  },
  {
    externalId: 'ET00509728',
    title: 'Mr Bhaarath',
    genres: ['Action', 'Comedy', 'Romance'],
    languages: ['Tamil'],
    certification: 'U',
    duration: 140,
    popularityLabel: '15.9K+ Likes',
    popularityScore: 83,
    rating: 8.1,
    formats: ['2D'],
    fallbackPoster: '/images/posters/mr-bhaarath.svg',
    backdrop: '/images/backdrops/mr-bhaarath.svg',
    sourceUrl: 'https://seats.movie/chennai/movies/mr-bhaarath-et00509728',
  },
  {
    externalId: 'ET00519986',
    title: 'Makkal Kaavalan',
    genres: ['Action', 'Drama', 'Thriller'],
    languages: ['Tamil'],
    certification: 'UA16+',
    duration: 148,
    popularityLabel: '7.4K+ Likes',
    popularityScore: 80,
    rating: 8.3,
    formats: ['2D'],
    fallbackPoster: '/images/posters/makkal-kaavalan.svg',
    backdrop: '/images/backdrops/makkal-kaavalan.svg',
    sourceUrl: 'https://seats.movie/chennai/movies/makkal-kaavalan-et00519986',
  },
  {
    externalId: 'ET00526280',
    title: 'Arivu',
    genres: ['Drama', 'Social'],
    languages: ['Tamil'],
    certification: 'UA13+',
    duration: 136,
    popularityLabel: '22.2K+ Likes',
    popularityScore: 85,
    rating: 8.4,
    formats: ['2D'],
    fallbackPoster: '/images/posters/arivu.svg',
    backdrop: '/images/backdrops/arivu.svg',
    sourceUrl: 'https://seats.movie/chennai/movies/arivu-et00526280',
  },
  {
    externalId: 'ET00451914',
    title: 'Ramayana',
    genres: ['Action', 'Adventure', 'Drama'],
    languages: ['Hindi', 'Tamil', 'Telugu', 'English'],
    certification: 'U',
    duration: 175,
    popularityLabel: '603K+ Likes',
    popularityScore: 98,
    rating: 9.2,
    featured: true,
    formats: ['2D', '3D', 'IMAX'],
    fallbackPoster: '/images/posters/ramayana.svg',
    backdrop: '/images/backdrops/ramayana.svg',
    sourceUrl: 'https://seats.movie/chennai/movies/ramayana-et00451914',
  },
  {
    externalId: 'SNAPSHOT-DELUXE',
    title: 'Deluxe',
    genres: ['Drama', 'Mystery'],
    languages: ['Tamil', 'English'],
    certification: 'UA',
    duration: 128,
    popularityLabel: 'Snapshot listing',
    popularityScore: 72,
    rating: 7.8,
    formats: ['2D'],
    fallbackPoster: '/images/posters/deluxe.svg',
    backdrop: '/images/backdrops/deluxe.svg',
    sourceUrl: SOURCE_URL,
  },
  {
    externalId: 'ET00522201',
    title: 'Train',
    genres: ['Action', 'Thriller'],
    languages: ['Tamil'],
    certification: 'UA16+',
    duration: 134,
    popularityLabel: '9.5K+ Likes',
    popularityScore: 81,
    rating: 8.0,
    formats: ['2D'],
    fallbackPoster: '/images/posters/train.svg',
    backdrop: '/images/backdrops/train.svg',
    sourceUrl: 'https://seats.movie/chennai/movies/train-et00522201',
  },
  {
    externalId: 'SNAPSHOT-606',
    title: '606',
    genres: ['Mystery', 'Thriller'],
    languages: ['Tamil', 'Malayalam'],
    certification: 'UA16+',
    duration: 124,
    popularityLabel: 'Snapshot listing',
    popularityScore: 71,
    rating: 7.7,
    formats: ['2D'],
    fallbackPoster: '/images/posters/606.svg',
    backdrop: '/images/backdrops/606.svg',
    sourceUrl: SOURCE_URL,
  },
  {
    externalId: 'ET00482388',
    title: 'AOT - Aakasamlo Oka Tara',
    genres: ['Drama', 'Romance'],
    languages: ['Telugu', 'Tamil'],
    certification: 'UA13+',
    duration: 144,
    popularityLabel: '45K+ Likes',
    popularityScore: 88,
    rating: 8.5,
    formats: ['2D'],
    fallbackPoster: '/images/posters/aot-tara.svg',
    backdrop: '/images/backdrops/aot-tara.svg',
    sourceUrl: 'https://seats.movie/chennai/movies/aot-aakasamlo-oka-tara-et00482388',
  },
  {
    externalId: 'SNAPSHOT-SCREENPLAY',
    title: 'Screenplay',
    genres: ['Drama', 'Thriller'],
    languages: ['Tamil', 'Malayalam'],
    certification: 'UA',
    duration: 130,
    popularityLabel: 'Snapshot listing',
    popularityScore: 74,
    rating: 8.0,
    formats: ['2D'],
    fallbackPoster: '/images/posters/screenplay.svg',
    backdrop: '/images/backdrops/screenplay.svg',
    sourceUrl: SOURCE_URL,
  },
  {
    externalId: 'ET00003004',
    title: 'Kabhi Khushi Kabhie Gham',
    genres: ['Drama', 'Family', 'Romance'],
    languages: ['Hindi'],
    certification: 'U',
    duration: 210,
    popularityLabel: '490+ Likes',
    popularityScore: 86,
    rating: 8.8,
    formats: ['2D'],
    fallbackPoster: '/images/posters/k3g.svg',
    backdrop: '/images/backdrops/k3g.svg',
    sourceUrl: 'https://seats.movie/chennai/movies/kabhi-khushi-kabhie-gham-et00003004',
  },
  {
    externalId: 'ET00502500',
    title: 'Eetha',
    genres: ['Drama', 'Musical'],
    languages: ['Tamil', 'Telugu'],
    certification: 'UA16+',
    duration: 138,
    popularityLabel: '90.6K+ Likes',
    popularityScore: 91,
    rating: 8.2,
    formats: ['2D'],
    fallbackPoster: '/images/posters/eetha.svg',
    backdrop: '/images/backdrops/eetha.svg',
    sourceUrl: 'https://seats.movie/chennai/movies/eetha-et00502500',
  },
  {
    externalId: 'ET00038721',
    title: 'Vinnaithaandi Varuvaayaa',
    genres: ['Drama', 'Romance'],
    languages: ['Tamil'],
    certification: 'UA',
    duration: 157,
    popularityLabel: 'Classic Re-release',
    popularityScore: 92,
    rating: 9.0,
    formats: ['2D'],
    fallbackPoster: '/images/posters/vtv.svg',
    backdrop: '/images/backdrops/vtv.svg',
    sourceUrl: 'https://seats.movie/chennai/movies/vinnaithaandi-varuvaayaa-et00038721',
  },
  {
    externalId: 'ET00526232',
    title: 'You Can See Everything',
    genres: ['Crime', 'Documentary'],
    languages: ['English', 'Tamil'],
    certification: 'A',
    duration: 118,
    popularityLabel: '8K+ Likes',
    popularityScore: 79,
    rating: 8.1,
    formats: ['2D'],
    fallbackPoster: '/images/posters/you-can-see-everything.svg',
    backdrop: '/images/backdrops/you-can-see-everything.svg',
    sourceUrl: 'https://seats.movie/chennai/movies/you-can-see-everything-et00526232',
  },
  {
    externalId: 'ET00526356',
    title: 'Hail Mary',
    genres: ['Crime', 'Drama', 'Mystery', 'Sci-Fi'],
    languages: ['English', 'Tamil'],
    certification: 'UA16+',
    duration: 146,
    popularityLabel: '11.2K+ Likes',
    popularityScore: 87,
    rating: 8.7,
    formats: ['2D', 'IMAX'],
    fallbackPoster: '/images/posters/hail-mary.svg',
    backdrop: '/images/backdrops/hail-mary.svg',
    sourceUrl: 'https://seats.movie/chennai/movies/hail-mary-et00526356',
    trailer: 'https://www.youtube.com/embed/m08TxIsFTRI',
    trailerSource: 'Amazon MGM Studios Official YouTube',
    trailerVerified: true,
  },
  {
    externalId: 'SNAPSHOT-GODZILLA',
    title: 'Godzilla Minus Zero',
    genres: ['Action', 'Sci-Fi', 'Adventure'],
    languages: ['Japanese', 'English', 'Tamil'],
    certification: 'UA13+',
    duration: 138,
    popularityLabel: 'Snapshot listing',
    popularityScore: 89,
    rating: 8.9,
    formats: ['2D', '3D', 'IMAX'],
    fallbackPoster: '/images/posters/godzilla-minus-zero.svg',
    backdrop: '/images/backdrops/godzilla-minus-zero.svg',
    sourceUrl: SOURCE_URL,
  },
  {
    externalId: 'SNAPSHOT-APPAKUTTY',
    title: 'Appakutty',
    genres: ['Drama', 'Family'],
    languages: ['Tamil'],
    certification: 'U',
    duration: 126,
    popularityLabel: 'Snapshot listing',
    popularityScore: 73,
    rating: 8.0,
    formats: ['2D'],
    fallbackPoster: '/images/posters/appakutty.svg',
    backdrop: '/images/backdrops/appakutty.svg',
    sourceUrl: SOURCE_URL,
  },
  {
    externalId: 'SNAPSHOT-RUKMINI',
    title: 'Alias Rukmini',
    genres: ['Drama', 'Mystery'],
    languages: ['Tamil', 'Hindi'],
    certification: 'UA',
    duration: 132,
    popularityLabel: 'Snapshot listing',
    popularityScore: 72,
    rating: 7.9,
    formats: ['2D'],
    fallbackPoster: '/images/posters/alias-rukmini.svg',
    backdrop: '/images/backdrops/alias-rukmini.svg',
    sourceUrl: SOURCE_URL,
  },
  {
    externalId: 'SNAPSHOT-YEH-PREM',
    title: 'Yeh Prem Mol Liya',
    genres: ['Romance', 'Drama'],
    languages: ['Hindi'],
    certification: 'U/A',
    duration: 135,
    popularityLabel: 'Snapshot listing',
    popularityScore: 70,
    rating: 7.8,
    formats: ['2D'],
    fallbackPoster: '/images/posters/yeh-prem-mol-liya.svg',
    backdrop: '/images/backdrops/yeh-prem-mol-liya.svg',
    sourceUrl: SOURCE_URL,
  },
  {
    externalId: 'ET00526483',
    title: 'The Weight',
    genres: ['Adventure', 'Crime', 'Drama'],
    languages: ['English'],
    certification: 'A',
    duration: 134,
    popularityLabel: '520+ Likes',
    popularityScore: 76,
    rating: 8.2,
    formats: ['2D'],
    fallbackPoster: '/images/posters/the-weight.svg',
    backdrop: '/images/backdrops/the-weight.svg',
    sourceUrl: 'https://seats.movie/chennai/movies/the-weight-et00526483',
  },
];

function parseIsoDurationMinutes(iso) {
  if (!iso) return null;
  const m = String(iso).match(/PT(?:(\d+)H)?(?:(\d+)M)?/i);
  if (!m) return null;
  const hrs = Number(m[1] || 0);
  const mins = Number(m[2] || 0);
  return hrs * 60 + mins || null;
}

function parsePopularityScore(likesText) {
  if (!likesText) return 65;
  const m = String(likesText).match(/([\d.]+)\s*([MK])?/i);
  if (!m) return 65;
  let val = Number(m[1]);
  if (m[2]?.toUpperCase() === 'M') val *= 1000000;
  else if (m[2]?.toUpperCase() === 'K') val *= 1000;
  if (val >= 1000000) return 99;
  if (val >= 500000) return 97;
  if (val >= 100000) return 94;
  if (val >= 40000) return 89;
  if (val >= 10000) return 83;
  if (val >= 1000) return 77;
  return 72;
}

function toYouTubeEmbed(url) {
  if (!url) return '';
  if (url.includes('youtube.com/embed/')) return url;
  const m = url.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
  if (m) return `https://www.youtube.com/embed/${m[1]}`;
  return '';
}

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function slugifyFallbackPoster(title) {
  const found = DATED_CHENNAI_SNAPSHOT.find(
    (m) => m.title.toLowerCase() === String(title).toLowerCase()
  );
  return found?.fallbackPoster || '/images/posters/vettaiyan.svg';
}

function slugifyFallbackBackdrop(title) {
  const found = DATED_CHENNAI_SNAPSHOT.find(
    (m) => m.title.toLowerCase() === String(title).toLowerCase()
  );
  return found?.backdrop || '/images/backdrops/vettaiyan.svg';
}

class MovieSourceService {
  constructor() {
    this.syncTimer = null;
    this.isSyncing = false;
  }

  /**
   * Respectfully inspects robots.txt before accessing any public page.
   * Never touches disallowed /api/ or /go/ endpoints or bypasses restrictions.
   */
  async checkRobotsPolicy() {
    try {
      const resp = await fetch(`${SOURCE_BASE}/robots.txt`, {
        headers: { 'User-Agent': 'CINEVERSE-Educational-Catalog-Sync/1.0' },
        signal: AbortSignal.timeout(7000),
      });
      if (!resp.ok) {
        return {
          allowed: false,
          note: `robots.txt returned HTTP ${resp.status}`,
        };
      }
      const text = await resp.text();
      const blocksRoot = /User-agent:\s*\*[\s\S]*?Disallow:\s*\/\s*$/im.test(text);
      const blocksChennai = /Disallow:\s*\/chennai\b/i.test(text);
      const allowed = !blocksRoot && !blocksChennai;
      return {
        allowed,
        note: allowed
          ? 'robots.txt permits public /chennai listing (disallows /api/ and /go/ — strictly respected)'
          : 'robots.txt disallows listing sync; use manual CSV/JSON import instead',
      };
    } catch (err) {
      return {
        allowed: false,
        note: `Unable to reach robots.txt (${err.message})`,
      };
    }
  }

  /**
   * Fetches publicly available movie cards from https://seats.movie/chennai
   * and enriches metadata from allowed Schema.org Movie JSON-LD blocks on /chennai/movies/* pages.
   */
  async fetchMovies() {
    const robots = await this.checkRobotsPolicy();
    if (!robots.allowed) {
      const err = new Error(robots.note);
      err.robotsBlocked = true;
      throw err;
    }

    const resp = await fetch(SOURCE_URL, {
      headers: {
        'User-Agent': 'CINEVERSE-Educational-Catalog-Sync/1.0',
        Accept: 'text/html',
      },
      signal: AbortSignal.timeout(12000),
    });

    if (!resp.ok) {
      throw new Error(`Source returned HTTP ${resp.status}`);
    }

    const html = await resp.text();
    const cardRegex = /<a\s+href="(\/chennai\/movies\/[^"]+)"[^>]*data-testid="movie-([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
    const rawItems = [];
    let match;

    while ((match = cardRegex.exec(html)) !== null) {
      const detailPath = match[1];
      const externalId = match[2];
      const inner = match[3];

      const imgMatch = inner.match(/<img[^>]*src="([^"]+)"[^>]*alt="([^"]+)"/i);
      const title = decodeHtmlEntities(imgMatch?.[2] || '');
      const poster = imgMatch?.[1] || '';

      // Extract certification badge & text chunks cleanly
      const stripped = decodeHtmlEntities(
        inner.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|')
      )
        .split('|')
        .map((s) => s.trim())
        .filter(Boolean);

      const certCandidate = stripped.find((t) => /^(U|UA|U\/A|UA13\+|UA16\+|A|S)$/i.test(t)) || 'U/A';
      const likesCandidate = stripped.find((t) => /Likes/i.test(t)) || '';
      const genreLine = stripped.find((t) => t.includes('·')) || '';
      const genres = genreLine
        ? genreLine.split('·').map((g) => g.trim()).filter(Boolean)
        : [];

      if (title) {
        rawItems.push({
          externalId,
          title,
          poster,
          certification: certCandidate,
          genres,
          popularityLabel: likesCandidate,
          sourceUrl: `${SOURCE_BASE}${detailPath}`,
        });
      }
    }

    // Politely enrich movie detail pages in small concurrent batches (Schema.org Movie JSON-LD + public YouTube trailer link)
    const enriched = [];
    const batchSize = 6;
    for (let i = 0; i < rawItems.length; i += batchSize) {
      const batch = rawItems.slice(i, i + batchSize);
      const settled = await Promise.allSettled(
        batch.map(async (item) => {
          let detailMeta = {};
          try {
            const dResp = await fetch(item.sourceUrl, {
              headers: { 'User-Agent': 'CINEVERSE-Educational-Catalog-Sync/1.0', Accept: 'text/html' },
              signal: AbortSignal.timeout(4000),
            });
            if (dResp.ok) {
              const dHtml = await dResp.text();
              const ldMatches = [...dHtml.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
              for (const ld of ldMatches) {
                try {
                  const parsed = JSON.parse(ld[1]);
                  if (parsed['@type'] === 'Movie') {
                    detailMeta = {
                      duration: parseIsoDurationMinutes(parsed.duration),
                      languages: Array.isArray(parsed.inLanguage)
                        ? parsed.inLanguage
                        : parsed.inLanguage
                          ? [parsed.inLanguage]
                          : undefined,
                      genres: Array.isArray(parsed.genre) ? parsed.genre : undefined,
                      certification: parsed.contentRating || undefined,
                      poster: parsed.image || undefined,
                    };
                  }
                } catch {
                  // Ignore malformed LD block
                }
              }
              const ytMatch = dHtml.match(/https:\/\/www\.youtube\.com\/(?:watch\?v=|embed\/)[a-zA-Z0-9_-]{11}/);
              if (ytMatch) {
                detailMeta.trailer = toYouTubeEmbed(ytMatch[0]);
                detailMeta.trailerSource = `${item.sourceUrl} (public listing)`;
                detailMeta.trailerVerified = Boolean(detailMeta.trailer);
              }
            }
          } catch {
            // Detail enrichment optional; never fail whole movie
          }
          return { ...item, ...detailMeta };
        })
      );
      for (let j = 0; j < settled.length; j++) {
        enriched.push(settled[j].status === 'fulfilled' ? settled[j].value : batch[j]);
      }
    }

    return { robots, rawItems: enriched };
  }

  normalizeMovieData(raw, syncMode = 'live_sync') {
    const title = String(raw.title || '').trim();
    const fallbackPoster = raw.fallbackPoster || slugifyFallbackPoster(title);
    const backdrop = raw.backdrop || slugifyFallbackBackdrop(title);
    const cert = ['U', 'U/A', 'UA', 'UA13+', 'UA16+', 'A', 'S', 'NR'].includes(raw.certification)
      ? raw.certification
      : 'U/A';

    const missingMetadata = [];
    if (!raw.description) missingMetadata.push('synopsis');
    if (!raw.director || raw.director === 'TBA') missingMetadata.push('director');
    if (!raw.trailer) missingMetadata.push('trailer');
    if (!raw.languages || raw.languages.length === 0) missingMetadata.push('languages');

    const snapshotMatch = DATED_CHENNAI_SNAPSHOT.find(
      (s) => s.title.toLowerCase() === title.toLowerCase() || (raw.externalId && s.externalId === raw.externalId)
    );

    const trailerUrl = toYouTubeEmbed(raw.trailer) || raw.trailer || snapshotMatch?.trailer || '';
    const trailerVerified = Boolean(raw.trailerVerified || (trailerUrl && snapshotMatch?.trailerVerified));

    return {
      externalId: raw.externalId || snapshotMatch?.externalId || undefined,
      title,
      description:
        raw.description ||
        `Currently listed in Chennai (${raw.popularityLabel || 'reference catalogue'}). Official synopsis not provided by source.`,
      poster: raw.poster || fallbackPoster,
      fallbackPoster,
      backdrop,
      trailer: trailerUrl,
      trailerSource: raw.trailerSource || snapshotMatch?.trailerSource || '',
      trailerVerified,
      sourceUrl: raw.sourceUrl || snapshotMatch?.sourceUrl || SOURCE_URL,
      popularityLabel: raw.popularityLabel || snapshotMatch?.popularityLabel || '',
      director: raw.director || 'Not specified by source',
      genres: raw.genres?.length ? raw.genres : snapshotMatch?.genres || ['Drama'],
      languages: raw.languages?.length ? raw.languages : snapshotMatch?.languages || ['Tamil'],
      formats: raw.formats?.length ? raw.formats : snapshotMatch?.formats || ['2D'],
      duration: Number(raw.duration) || snapshotMatch?.duration || 135,
      certification: cert,
      releaseDate: raw.releaseDate ? new Date(raw.releaseDate) : new Date(SNAPSHOT_DATE),
      status: raw.status || 'now_showing',
      rating: Number(raw.rating) || snapshotMatch?.rating || 8.0,
      popularityScore:
        Number(raw.popularityScore) || parsePopularityScore(raw.popularityLabel) || snapshotMatch?.popularityScore || 75,
      featured: Boolean(raw.featured ?? snapshotMatch?.featured),
      isDemo: true,
      provenance: {
        source:
          syncMode === 'dated_snapshot'
            ? `seats.movie/chennai (dated snapshot ${SNAPSHOT_DATE})`
            : syncMode === 'manual_import'
              ? 'Manual Admin CSV/JSON Import'
              : 'seats.movie/chennai',
        sourceUrl: raw.sourceUrl || SOURCE_URL,
        syncMode,
        verified: syncMode === 'live_sync',
        isDatedSnapshot: syncMode === 'dated_snapshot',
        lastSyncedAt: new Date(),
        missingMetadata,
      },
    };
  }

  validateMovieData(movie) {
    const errors = [];
    if (!movie.title || movie.title.length < 1) errors.push('Missing title');
    if (!movie.poster) errors.push('Missing poster');
    return { valid: errors.length === 0, errors };
  }

  detectChanges(existing, incoming) {
    if (!existing) return { isNew: true, changed: true };
    const changed =
      existing.title !== incoming.title ||
      existing.certification !== incoming.certification ||
      existing.popularityLabel !== incoming.popularityLabel ||
      JSON.stringify(existing.genres) !== JSON.stringify(incoming.genres) ||
      (incoming.poster && existing.poster !== incoming.poster) ||
      (incoming.trailer && !existing.trailer);
    return { isNew: false, changed };
  }

  async markUnavailableMovies(activeTitlesLower, sourcePattern = 'seats.movie') {
    if (!activeTitlesLower || activeTitlesLower.size === 0) return 0;
    const candidates = await Movie.find({
      'provenance.source': new RegExp(sourcePattern, 'i'),
      status: 'now_showing',
    });
    let count = 0;
    for (const m of candidates) {
      if (!activeTitlesLower.has(m.title.toLowerCase())) {
        m.status = 'unavailable';
        await m.save();
        count += 1;
      }
    }
    return count;
  }

  async ensureDemoShowsForMovies(movies) {
    const cinemas = await Cinema.find().populate('screens');
    if (!cinemas.length) return;
    const timeSlots = ['10:15', '13:45', '17:15', '20:30'];
    const today = new Date();
    const dates = [0, 1, 2].map((off) => {
      const d = new Date(today);
      d.setDate(d.getDate() + off);
      return d.toISOString().slice(0, 10);
    });

    for (let mIdx = 0; mIdx < movies.length; mIdx++) {
      const movie = movies[mIdx];
      if (movie.status !== 'now_showing') continue;
      const existingCount = await Show.countDocuments({ movieId: movie._id, status: 'active' });
      if (existingCount > 0) continue;

      const showsBatch = [];
      for (const dateStr of dates) {
        for (let cIdx = 0; cIdx < Math.min(3, cinemas.length); cIdx++) {
          const cinema = cinemas[(mIdx + cIdx) % cinemas.length];
          const screens = await Screen.find({ cinemaId: cinema._id });
          const screen = screens[0];
          if (!screen) continue;

          const startTime = timeSlots[(mIdx + cIdx) % timeSlots.length];
          const format =
            movie.formats?.includes('IMAX') && screen.formats?.includes('IMAX')
              ? 'IMAX'
              : movie.formats?.includes('3D') && screen.formats?.includes('3D')
                ? '3D'
                : '2D';
          const base = format === 'IMAX' ? 320 : format === '3D' ? 240 : 190;
          const totalSeats = screen.seats.length;
          const bookedSeats = [];
          const seedCount = Math.floor(totalSeats * 0.16);
          for (let b = 0; b < seedCount; b++) {
            const sid = screen.seats[(b * 7 + mIdx + cIdx) % totalSeats]?.seatId;
            if (sid && !bookedSeats.includes(sid)) bookedSeats.push(sid);
          }

          showsBatch.push({
            movieId: movie._id,
            cinemaId: cinema._id,
            screenId: screen._id,
            date: dateStr,
            startTime,
            format,
            language: movie.languages?.[0] || 'Tamil',
            ticketPricing: {
              standard: base,
              premium: Math.round(base * 1.35),
              recliner: Math.round(base * 1.95),
              accessible: base,
            },
            inventory: {
              totalSeats,
              bookedSeats,
              unavailableSeats: [],
              heldSeats: [],
            },
            status: 'active',
            isDemo: true,
          });
        }
      }
      if (showsBatch.length) await Show.insertMany(showsBatch);
    }
  }

  async logSyncHistory(entry) {
    return SyncLog.create(entry);
  }

  async getSyncHistory(limit = 10) {
    return SyncLog.find().sort({ createdAt: -1 }).limit(limit);
  }

  async synchronizeMovies({ mode = 'live_sync', customMovies = null } = {}) {
    if (this.isSyncing) {
      return { skipped: true, message: 'A synchronization job is already running.' };
    }
    this.isSyncing = true;
    const startedAt = new Date();
    let robotsInfo = { allowed: true, note: 'Snapshot / manual import' };
    let rawList = [];

    try {
      if (Array.isArray(customMovies)) {
        rawList = customMovies;
      } else if (mode === 'snapshot_seed') {
        rawList = DATED_CHENNAI_SNAPSHOT;
      } else {
        const fetched = await this.fetchMovies();
        robotsInfo = fetched.robots;
        rawList = fetched.rawItems;
      }

      if (!rawList.length) {
        const log = await this.logSyncHistory({
          source: SOURCE_URL,
          mode,
          status: 'failed',
          robotsAllowed: robotsInfo.allowed,
          robotsNote: robotsInfo.note,
          errorMessage: 'Zero movies returned from source; existing catalogue preserved.',
          startedAt,
          finishedAt: new Date(),
        });
        return { log, importedCount: 0, updatedCount: 0 };
      }

      const syncModeTag =
        mode === 'snapshot_seed'
          ? 'dated_snapshot'
          : mode.startsWith('manual_')
            ? 'manual_import'
            : 'live_sync';

      let importedCount = 0;
      let updatedCount = 0;
      let failedCount = 0;
      let missingMetadataCount = 0;
      const activeTitlesLower = new Set();
      const syncedMovies = [];
      const details = [];

      for (const raw of rawList) {
        try {
          const normalized = this.normalizeMovieData(raw, syncModeTag);
          const validation = this.validateMovieData(normalized);
          if (!validation.valid) {
            failedCount += 1;
            details.push(`Skipped invalid record (${raw.title || 'unknown'}): ${validation.errors.join(', ')}`);
            continue;
          }

          if (normalized.provenance.missingMetadata.length > 0) {
            missingMetadataCount += 1;
          }

          activeTitlesLower.add(normalized.title.toLowerCase());

          const existing = await Movie.findOne({
            $or: [
              ...(normalized.externalId ? [{ externalId: normalized.externalId }] : []),
              { title: new RegExp(`^${normalized.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
            ],
          });

          const { isNew, changed } = this.detectChanges(existing, normalized);

          if (isNew) {
            const created = await Movie.create(normalized);
            syncedMovies.push(created);
            importedCount += 1;
          } else {
            // Preserve admin-curated verified trailers or custom descriptions if already set
            if (existing.trailerVerified && !normalized.trailerVerified) {
              normalized.trailer = existing.trailer;
              normalized.trailerVerified = true;
              normalized.trailerSource = existing.trailerSource;
            }
            if (existing.description && !existing.description.includes('Official synopsis not provided')) {
              normalized.description = existing.description;
            }
            Object.assign(existing, normalized);
            await existing.save();
            syncedMovies.push(existing);
            if (changed) updatedCount += 1;
          }
        } catch (itemErr) {
          failedCount += 1;
          details.push(`Error importing ${raw.title || 'movie'}: ${itemErr.message}`);
        }
      }

      // Only mark missing movies unavailable after a full successful live sync (never on snapshot/failed sync)
      let unavailableCount = 0;
      if (syncModeTag === 'live_sync' && importedCount + updatedCount >= 5) {
        unavailableCount = await this.markUnavailableMovies(activeTitlesLower);
      }

      await this.ensureDemoShowsForMovies(syncedMovies);

      const log = await this.logSyncHistory({
        source: SOURCE_URL,
        mode,
        status: failedCount > 0 ? 'partial' : 'success',
        robotsAllowed: robotsInfo.allowed,
        robotsNote: robotsInfo.note,
        importedCount,
        updatedCount,
        unavailableCount,
        failedCount,
        missingMetadataCount,
        details: details.slice(0, 15),
        startedAt,
        finishedAt: new Date(),
      });

      return { log, importedCount, updatedCount, unavailableCount, failedCount, missingMetadataCount };
    } catch (err) {
      // Never remove existing movies if a sync attempt fails!
      const log = await this.logSyncHistory({
        source: SOURCE_URL,
        mode,
        status: err.robotsBlocked ? 'blocked' : 'failed',
        robotsAllowed: !err.robotsBlocked,
        robotsNote: robotsInfo.note,
        errorMessage: `${err.message} (existing catalogue preserved)`,
        startedAt,
        finishedAt: new Date(),
      });
      return { log, error: err.message };
    } finally {
      this.isSyncing = false;
    }
  }

  async importFromCSV(csvText) {
    const lines = String(csvText || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      throw new Error('CSV must include a header row and at least one movie row');
    }
    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
    const items = lines.slice(1).map((line) => {
      const cols = line.split(',').map((c) => c.trim());
      const obj = {};
      headers.forEach((h, i) => {
        obj[h] = cols[i] || '';
      });
      return {
        title: obj.title,
        genres: obj.genres ? obj.genres.split('|').map((s) => s.trim()) : ['Drama'],
        languages: obj.languages ? obj.languages.split('|').map((s) => s.trim()) : ['Tamil'],
        certification: obj.certification || 'U/A',
        duration: Number(obj.duration) || 135,
        poster: obj.poster || '',
        trailer: obj.trailer || '',
        sourceUrl: obj.sourceurl || obj.source_url || '',
        description: obj.description || '',
      };
    });
    return this.synchronizeMovies({ mode: 'manual_csv_import', customMovies: items });
  }

  async importFromJSON(items) {
    if (!Array.isArray(items) || items.length === 0) {
      throw new Error('JSON import requires a non-empty array of movie objects');
    }
    return this.synchronizeMovies({ mode: 'manual_json_import', customMovies: items });
  }

  startScheduledSync() {
    const intervalMinutes = Math.max(15, Number(process.env.SYNC_INTERVAL_MINUTES || 360));
    if (this.syncTimer) clearInterval(this.syncTimer);
    this.syncTimer = setInterval(() => {
      this.synchronizeMovies({ mode: 'scheduled_sync' }).catch((err) => {
        console.warn('[SYNC] Scheduled sync failed cleanly:', err.message);
      });
    }, intervalMinutes * 60 * 1000);
    console.log(`[SYNC] Scheduled movie sync configured every ${intervalMinutes} minutes`);
  }
}

export default new MovieSourceService();
