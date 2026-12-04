import { createClient } from '@supabase/supabase-js';

const envUrl = import.meta.env.VITE_SUPABASE_URL;
const DIRECT_SUPABASE_URL = (envUrl && !envUrl.includes('fnglpkmehsxrlzubdtcl'))
  ? envUrl.replace(/\/+$/, '')
  : 'https://lhvklncwlcjoftgmolol.supabase.co';

// Route Supabase requests through the same-origin /sb proxy (Vercel rewrite / Vite proxy)
// so ISP DNS blocks or third-party blockers on *.supabase.co never cause "Failed to fetch".
const supabaseUrl = (typeof window !== 'undefined' && window.location?.origin)
  ? `${window.location.origin}/sb`
  : DIRECT_SUPABASE_URL;

const toProxyUrl = (url) => {
  if (!url || typeof url !== 'string') return url;
  if (url.startsWith(DIRECT_SUPABASE_URL + '/')) {
    return '/sb/' + url.slice(DIRECT_SUPABASE_URL.length + 1);
  }
  if (typeof window !== 'undefined' && window.location?.origin && url.startsWith(window.location.origin + '/sb/')) {
    return url.slice(window.location.origin.length);
  }
  return url;
};

const toCanonicalUrl = (url) => {
  if (!url || typeof url !== 'string') return url;
  if (url.startsWith('/sb/')) {
    return `${DIRECT_SUPABASE_URL}/${url.slice(4)}`;
  }
  if (typeof window !== 'undefined' && window.location?.origin && url.startsWith(window.location.origin + '/sb/')) {
    return `${DIRECT_SUPABASE_URL}/${url.slice(window.location.origin.length + 4)}`;
  }
  return url;
};

const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabaseAnonKey = (envKey && !envKey.includes('jylyuRiPQwpAoeKzNGyWyA'))
  ? envKey
  : 'sb_publishable_cTL5KcawClTbUZeED2LDhg_zOiiEA6n';

export const supabase = (supabaseUrl && supabaseAnonKey)
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

/**
 * Tests live connectivity to the Supabase project.
 * Returns { ok: true } if reachable, or { ok: false, message } on failure.
 */
export const checkSupabaseConnection = async () => {
  if (!supabase) return { ok: false, message: 'Supabase client not configured — check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.' };
  try {
    const { error } = await supabase.from('portfolio_settings').select('id').limit(1).maybeSingle();
    if (error) {
      const msg = error.message || 'Unknown Supabase error';
      if (msg.toLowerCase().includes('paused') || msg.includes('540') || msg.includes('503')) {
        return { ok: false, message: 'Supabase project appears to be paused. Open supabase.com and click "Restore project".' };
      }
      return { ok: false, message: msg };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, message: err?.message || 'Network error — Supabase project may be paused or unreachable.' };
  }
};

export const defaultData = {
  version: 2,
  adminPassword: import.meta.env.VITE_ADMIN_PASSWORD || 'Kumar@10',
  hero: {
    eyebrow: 'Visual Storyteller',
    name: 'Muthukumaran',
    nameAccent: 'Photographer',
    tagline: 'Capturing the raw essence of human emotions, the sublime grandeur of natural landscapes, and the timeless magic of life\'s fleeting moments through an artistic lens.',
    ctaText: 'View Portfolio',
    heroImageIds: [] // optional specific gallery image IDs to showcase in hero
  },
  stats: [
    { number: '5+', label: 'Years Experience' },
    { number: '150+', label: 'Projects Completed' },
    { number: '30+', label: 'Awards Won' },
    { number: '100%', label: 'Happy Clients' }
  ],
  about: {
    eyebrow: 'The Storyteller',
    title: 'Behind the Lens',
    profilePhoto: '/profile.jpg',
    bio1: 'I am Muthukumaran, a visual storyteller based in Chennai, India. For over half a decade, I have dedicated myself to freezing moments in time that speak a universal language of emotion, elegance, and beauty. My approach is minimalist yet deeply expressive, focusing on light, shadows, and the genuine connections between my subjects and their environments.',
    bio2: 'Whether it is a candid glance at a bustling wedding, a pristine landscape bathed in golden light, or a bold commercial portrait, my goal is to craft images that resonate with authenticity and stay etched in your memory forever.',
    details: [
      { label: 'Camera Body', value: 'Sony α7 III | Sony α7 IV | Canon 5D Mark IV' },
      { label: 'Prime Lenses', value: '50mm f/1.8 GM / 85mm f/1.2 GM' },
      { label: 'Zoom Lens', value: '24-70mm f/2.8 GM / 70-200mm f/2.8 GM' },
      { label: 'My Style', value: 'Cinematic, Raw, Documentary' },
      { label: 'Availability', value: 'Worldwide / Commissions Open' }
    ],
    skills: ['Portraiture', 'Landscape', 'Fashion', 'Wedding', 'Street', 'Commercial', 'Post-processing']
  },
  services: [
    {
      icon: 'bi-person',
      num: '01',
      title: 'Editorial Portraiture',
      desc: 'High-end portraits tailored for editorials, artists, professionals, and corporate profiles, focusing on personality and unique identity.',
      price: 'Starts at $250'
    },
    {
      icon: 'bi-camera',
      num: '02',
      title: 'Commercial & Fashion',
      desc: 'Striking visuals designed to amplify brand stories, showcase clothing, and create impactful marketing campaigns.',
      price: 'Starts at $600'
    },
    {
      icon: 'bi-heart',
      num: '03',
      title: 'Luxury Weddings',
      desc: 'Cinematic, documentary-style wedding storytelling that preserves every teardrop, laughter, and magical glance forever.',
      price: 'Starts at $1500'
    },
    {
      icon: 'bi-globe2',
      num: '04',
      title: 'Fine Art Landscapes',
      desc: 'Stunning, high-resolution prints of landscapes from around the world, perfect for residential, commercial or gallery spaces.',
      price: 'Starts at $150'
    }
  ],
  gallery: [],
  testimonials: [
    {
      id: 't1',
      rating: 5,
      text: 'Muthu has a rare ability to capture not just what a moment looks like, but what it feels like. Our wedding album is a masterpiece that we will cherish for generations.',
      author: 'Aarav & Riya',
      role: 'Wedding Clients',
      img: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=150&auto=format&fit=crop'
    },
    {
      id: 't2',
      rating: 5,
      text: 'Working with Muthukumaran on our brand campaign was an absolute pleasure. He understood the brief perfectly and delivered visuals that elevated our brand presence.',
      author: 'Vikram Mehta',
      role: 'Creative Director, V-Mode',
      img: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=150&auto=format&fit=crop'
    },
    {
      id: 't3',
      rating: 5,
      text: 'His fine-art landscape prints transformed our hotel lobby. The attention to detail, lighting, and composition is breathtaking. Highly professional service.',
      author: 'Samantha Ross',
      role: 'Interiors Director, Horizon Hotels',
      img: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=150&auto=format&fit=crop'
    }
  ],
  contact: {
    email: 'kumarkannagi2000@gmail.com',
    phone: '+91 9943670421',
    address: 'No 40 Manavalan street andal nagar perambur chennai 600011',
    instagram: 'https://www.instagram.com/surreal7mmlens?stkn=ajA0M3YyYXpnbHRl',
    twitter: 'https://twitter.com/muthuvisuals',
    facebook: 'https://facebook.com/muthuvisuals'
  }
};

/**
 * Reads portfolio data from Supabase cloud database (single source of truth).
 * Gallery items are NEVER loaded from localStorage so stale/old images never appear
 * and every device sees the exact same live gallery.
 */
export const getPortfolioData = async () => {
  let localData = null;
  try {
    const localStr = localStorage.getItem('muthu_portfolio_db');
    if (localStr) {
      localData = JSON.parse(localStr);
      if (localData) {
        let changed = false;
        if (!localData.version || localData.version < 2) {
          localData.version = 2;
          changed = true;
        }
        // Scrub any legacy cached gallery images from localStorage
        if (Array.isArray(localData.gallery) && localData.gallery.length > 0) {
          localData.gallery = [];
          changed = true;
        }
        if (!localData.about?.profilePhoto || localData.about.profilePhoto.includes('unsplash.com')) {
          localData.about = { ...(localData.about || {}), profilePhoto: '/profile.jpg' };
          changed = true;
        }
        if (!localData.contact?.instagram || localData.contact.instagram.includes('muthu.visuals')) {
          localData.contact = { ...(localData.contact || {}), instagram: 'https://www.instagram.com/surreal7mmlens?stkn=ajA0M3YyYXpnbHRl' };
          changed = true;
        }
        if (changed) {
          try {
            localStorage.setItem('muthu_portfolio_db', JSON.stringify(localData));
          } catch (_e) {}
        }
      }
    }
  } catch (err) {
    console.warn('Could not read from local storage:', err);
  }

  if (supabase) {
    try {
      const { data: dbData, error } = await supabase
        .from('portfolio_settings')
        .select('*')
        .eq('id', 'main_settings')
        .maybeSingle();

      if (!error && dbData) {
        // Sanitize stale cloud data if needed
        if (dbData.about?.profilePhoto?.includes('unsplash.com')) {
          dbData.about.profilePhoto = '/profile.jpg';
        } else if (dbData.about?.profilePhoto) {
          dbData.about.profilePhoto = toProxyUrl(dbData.about.profilePhoto);
        }
        if (dbData.contact?.instagram?.includes('muthu.visuals')) {
          dbData.contact.instagram = 'https://www.instagram.com/surreal7mmlens?stkn=ajA0M3YyYXpnbHRl';
        }

        // Cloud is the ONLY source of truth for gallery — always override local
        const cloudGallery = Array.isArray(dbData.gallery)
          ? dbData.gallery
              .filter(item => item && item.url && !item.url.startsWith('data:'))
              .map(item => ({ ...item, url: toProxyUrl(item.url) }))
          : [];

        const merged = {
          ...defaultData,
          ...dbData,
          gallery: cloudGallery,
          adminPassword: dbData.adminPassword || dbData.adminpassword || localData?.adminPassword || defaultData.adminPassword
        };

        // Keep only non-gallery metadata in localStorage (never cache gallery images locally)
        try {
          localStorage.setItem('muthu_portfolio_db', JSON.stringify({ ...merged, gallery: [] }));
        } catch (_e) {}
        return merged;
      }
    } catch (err) {
      console.warn('Supabase fetch failed, falling back to local storage cache:', err);
    }
  }

  // Fallback to local storage ONLY for non-gallery fields (contact, about etc.).
  // Always return an empty gallery if Supabase is unreachable, to avoid showing stale/AI images.
  if (localData) {
    return {
      ...defaultData,
      ...localData,
      gallery: [],
      adminPassword: localData.adminPassword || defaultData.adminPassword
    };
  }

  return defaultData;
};

/**
 * Saves portfolio data to Supabase FIRST (cloud-authoritative),
 * then updates localStorage (without raw gallery base64) and notifies active listeners.
 * Throws on cloud error so caller knows sync failed and does NOT diverge across devices.
 */
export const savePortfolioData = async (data) => {
  const sanitizedGallery = (data.gallery || [])
    .filter(item => item && item.url && !item.url.startsWith('data:'));

  const uiGallery = sanitizedGallery.map(item => ({ ...item, url: toProxyUrl(item.url) }));
  const dbGallery = sanitizedGallery.map(item => ({ ...item, url: toCanonicalUrl(item.url) }));

  const uiAbout = data.about
    ? { ...data.about, profilePhoto: toProxyUrl(data.about.profilePhoto) }
    : defaultData.about;
  const dbAbout = data.about
    ? { ...data.about, profilePhoto: toCanonicalUrl(data.about.profilePhoto) }
    : defaultData.about;

  const payload = {
    ...defaultData,
    ...data,
    about: uiAbout,
    gallery: uiGallery,
    updated_at: new Date().toISOString()
  };

  if (!supabase) {
    throw new Error('Supabase client is not configured. Changes cannot sync across devices.');
  }

  // 1. Persist to Supabase cloud FIRST — must succeed before updating local state/cache
  const { error } = await supabase
    .from('portfolio_settings')
    .upsert({
      id: 'main_settings',
      hero: payload.hero,
      stats: payload.stats,
      about: dbAbout,
      services: payload.services,
      gallery: dbGallery,
      testimonials: payload.testimonials,
      contact: payload.contact,
      adminpassword: payload.adminPassword,
      updated_at: payload.updated_at
    });

  if (error) {
    console.error('Supabase portfolio_settings sync error:', error.message);
    throw new Error(error.message || 'Failed to save to cloud database.');
  }

  // 2. Only after cloud succeeds, store metadata in localStorage (never cache gallery locally)
  try {
    localStorage.setItem('muthu_portfolio_db', JSON.stringify({ ...payload, gallery: [] }));
  } catch (err) {
    console.warn('localStorage write warning:', err);
  }

  // 3. Broadcast update event so open tabs/components re-render immediately
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('portfolio_data_updated', { detail: payload }));
  }

  return payload;
};

/**
 * Fetches contact inquiries from Supabase or localStorage fallback
 */
export const getLeads = async () => {
  if (supabase) {
    try {
      const { data: leads, error } = await supabase
        .from('portfolio_leads')
        .select('*')
        .order('date', { ascending: false });

      if (!error && leads) {
        // Sync to local
        try {
          localStorage.setItem('muthu_portfolio_leads', JSON.stringify(leads));
        } catch (_e) {}
        return leads;
      }
    } catch (_err) {
      console.warn('Supabase leads read failed, falling back to local storage');
    }
  }

  try {
    const local = localStorage.getItem('muthu_portfolio_leads');
    if (local) {
      return JSON.parse(local);
    }
  } catch (_e) {}

  return [];
};

/**
 * Adds a new contact inquiry to both localStorage and Supabase
 */
export const addLead = async (lead) => {
  // 1. Save to local storage first
  try {
    const local = localStorage.getItem('muthu_portfolio_leads');
    const list = local ? JSON.parse(local) : [];
    const updated = [lead, ...list];
    localStorage.setItem('muthu_portfolio_leads', JSON.stringify(updated));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('portfolio_leads_updated', { detail: updated }));
    }
  } catch (err) {
    console.warn('Error saving lead locally:', err);
  }

  // 2. Save to Supabase if configured
  if (supabase) {
    try {
      const { error } = await supabase
        .from('portfolio_leads')
        .insert([lead]);
      if (error) {
        console.warn('Supabase portfolio_leads insert notice:', error.message);
      }
    } catch (err) {
      console.warn('Failed to add lead to Supabase cloud:', err);
    }
  }

  return lead;
};

/**
 * Deletes a lead inquiry by id
 */
export const deleteLead = async (id) => {
  try {
    const local = localStorage.getItem('muthu_portfolio_leads');
    if (local) {
      const list = JSON.parse(local);
      const filtered = list.filter(l => l.id !== id);
      localStorage.setItem('muthu_portfolio_leads', JSON.stringify(filtered));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('portfolio_leads_updated', { detail: filtered }));
      }
    }
  } catch (_err) {}

  if (supabase) {
    try {
      const { error } = await supabase
        .from('portfolio_leads')
        .delete()
        .eq('id', id);
      if (error) throw error;
    } catch (err) {
      console.warn('Failed to delete lead in Supabase:', err);
    }
  }
};

/**
 * Uploads an image file OR base64 data URL to Supabase Storage ('gallery' bucket).
 * Returns { url, error } so callers can surface exact bucket/network errors.
 */
export const uploadImageToStorageWithDetails = async (fileOrBase64) => {
  if (!supabase) {
    return { url: null, error: 'Supabase client is not configured.' };
  }
  try {
    let file = fileOrBase64;
    let cleanExt = 'jpg';

    // If it's a base64 string, convert to Blob first
    if (typeof fileOrBase64 === 'string' && fileOrBase64.startsWith('data:')) {
      const [header, base64Data] = fileOrBase64.split(',');
      const mimeMatch = header.match(/data:([^;]+)/);
      const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
      cleanExt = mimeType.split('/')[1]?.replace('jpeg', 'jpg') || 'jpg';
      const byteChars = atob(base64Data);
      const byteArray = new Uint8Array(byteChars.length);
      for (let i = 0; i < byteChars.length; i++) {
        byteArray[i] = byteChars.charCodeAt(i);
      }
      file = new Blob([byteArray], { type: mimeType });
    } else if (fileOrBase64 instanceof File || fileOrBase64 instanceof Blob) {
      const name = fileOrBase64.name || '';
      const ext = name.split('.').pop() || 'jpg';
      cleanExt = ext.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
    }

    const fileName = `img_${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${cleanExt}`;
    const filePath = `uploads/${fileName}`;
    const contentType = file.type || 'image/jpeg';

    const { data, error } = await supabase.storage
      .from('gallery')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: true,
        contentType
      });

    if (!error && data) {
      const { data: pubData } = supabase.storage
        .from('gallery')
        .getPublicUrl(filePath);
      if (pubData?.publicUrl) {
        return { url: toProxyUrl(pubData.publicUrl), error: null };
      }
      return { url: null, error: 'Upload succeeded, but public URL could not be generated.' };
    }

    const errMsg = error?.message || 'Storage upload failed.';
    console.warn('Supabase storage upload notice:', errMsg);
    return { url: null, error: errMsg };
  } catch (err) {
    const errMsg = err?.message || 'Network error while uploading image.';
    console.warn('Storage upload exception:', errMsg);
    return { url: null, error: errMsg };
  }
};

/**
 * Uploads an image file OR base64 data URL to Supabase Storage ('gallery' bucket).
 * Returns the public URL if successful, or null if storage bucket is not configured / fails.
 */
export const uploadImageToStorage = async (fileOrBase64) => {
  const { url } = await uploadImageToStorageWithDetails(fileOrBase64);
  return url;
};

/**
 * Utility: Compresses uploaded image via Canvas to prevent large base64 strings
 * that blow localStorage limits or slow down page loads.
 */
export const compressImage = (file, maxWidth = 1100, maxHeight = 1100, quality = 0.72) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(compressedDataUrl);
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};
