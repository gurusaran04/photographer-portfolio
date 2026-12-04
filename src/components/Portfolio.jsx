import React, { useState, useEffect } from 'react';
import { getPortfolioData, addLead, supabase } from '../data/db';

export default function Portfolio() {
  // Start with null — Supabase is the single source of truth.
  // Do NOT pre-load gallery from defaultData to prevent flash of stale images.
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState('All');
  const [lightbox, setLightbox] = useState(null);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [headerScrolled, setHeaderScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mousePos, setMousePos] = useState({ x: -100, y: -100 });
  const [ringPos, setRingPos] = useState({ x: -100, y: -100 });

  // Contact Form States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [contactSuccess, setContactSuccess] = useState(false);
  const [contactError, setContactError] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });

  // Load and listen to live data updates
  useEffect(() => {
    let isMounted = true;

    const loadData = () => {
      getPortfolioData().then(dbData => {
        if (isMounted && dbData) {
          setData(dbData);
        }
      });
    };

    loadData();

    // Re-render when Admin updates data in this window or another tab
    const handleDataUpdate = (e) => {
      if (e.detail) {
        setData(e.detail);
      } else {
        loadData();
      }
    };

    const handleStorageUpdate = (e) => {
      if (e.key === 'muthu_portfolio_db') {
        loadData();
      }
    };

    const handleScroll = () => {
      setHeaderScrolled(window.scrollY > 40);
    };

    const handleMouseMove = (e) => {
      setMousePos({ x: e.clientX, y: e.clientY });
      setRingPos({ x: e.clientX, y: e.clientY });
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setLightbox(null);
        setMobileMenuOpen(false);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        loadData();
      }
    };

    window.addEventListener('portfolio_data_updated', handleDataUpdate);
    window.addEventListener('storage', handleStorageUpdate);
    window.addEventListener('focus', loadData);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('scroll', handleScroll);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('keydown', handleKeyDown);

    // Subscribe to live Supabase database updates across devices
    let channel = null;
    if (supabase) {
      channel = supabase
        .channel('portfolio_live_sync')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'portfolio_settings',
            filter: 'id=eq.main_settings'
          },
          () => {
            loadData();
          }
        )
        .subscribe();
    }

    return () => {
      isMounted = false;
      window.removeEventListener('portfolio_data_updated', handleDataUpdate);
      window.removeEventListener('storage', handleStorageUpdate);
      window.removeEventListener('focus', loadData);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('keydown', handleKeyDown);
      if (channel && supabase) {
        supabase.removeChannel(channel);
      }
    };
  }, []);

  // Loading screen while Supabase fetches data
  if (!data) {
    return (
      <div style={{
        background: '#0a0a0a',
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#c9a96e',
        fontFamily: "'Cormorant Garamond', serif"
      }}>
        <div style={{
          width: '42px', height: '42px',
          border: '2px solid rgba(201,169,110,0.2)',
          borderTopColor: '#c9a96e',
          borderRadius: '50%',
          animation: 'spin 0.9s linear infinite',
          marginBottom: '20px'
        }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        <div style={{ fontSize: 'clamp(1.1rem, 4vw, 1.4rem)', letterSpacing: '0.12em', textAlign: 'center', padding: '0 20px' }}>
          Muthukumaran — Visual Portfolio
        </div>
        <div style={{ fontSize: '0.72rem', color: '#888', letterSpacing: '0.2em', textTransform: 'uppercase', marginTop: '8px' }}>
          Loading...
        </div>
      </div>
    );
  }

  const galleryList = Array.isArray(data.gallery) ? data.gallery : [];

  const cleanCategory = (cat) => {
    if (!cat) return 'General';
    const trimmed = String(cat).trim();
    return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
  };

  const categories = ['All', ...new Set(galleryList.map(item => cleanCategory(item.category)))];
  const activeFilter = categories.includes(filter) ? filter : 'All';
  const filteredGallery = activeFilter === 'All'
    ? galleryList
    : galleryList.filter(item => cleanCategory(item.category) === activeFilter);

  const openLightbox = (index) => {
    setLightboxIndex(index);
    setLightbox(filteredGallery[index]);
  };

  const prevLightbox = (e) => {
    e?.stopPropagation();
    if (filteredGallery.length === 0) return;
    const newIdx = (lightboxIndex - 1 + filteredGallery.length) % filteredGallery.length;
    setLightboxIndex(newIdx);
    setLightbox(filteredGallery[newIdx]);
  };

  const nextLightbox = (e) => {
    e?.stopPropagation();
    if (filteredGallery.length === 0) return;
    const newIdx = (lightboxIndex + 1) % filteredGallery.length;
    setLightboxIndex(newIdx);
    setLightbox(filteredGallery[newIdx]);
  };

  // Hero background grid: use uploaded gallery photos, repeat if fewer than 8
  const heroGridPhotos = galleryList.length > 0
    ? [...galleryList, ...galleryList, ...galleryList].slice(0, 8)
    : [];

  // Format date for testimonials
  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    try {
      return new Date(dateStr).toLocaleDateString('en-IN', { year: 'numeric', month: 'short' });
    } catch {
      return '';
    }
  };

  // Contact Form
  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setContactError('');

    const newLead = {
      id: 'l_' + Date.now(),
      name: formData.name.trim(),
      email: formData.email.trim(),
      subject: formData.subject.trim() || 'General Inquiry',
      message: formData.message.trim(),
      date: new Date().toISOString()
    };

    if (!newLead.name || !newLead.email || !newLead.message) {
      setContactError('Please fill in all required fields.');
      setIsSubmitting(false);
      return;
    }

    try {
      await addLead(newLead);

      // EmailJS notification — non-blocking
      try {
        const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID || 'service_280fbj4';
        const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID || 'template_wnt6888';
        const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY || 'eHSTK7sPGtsiF8p0B';

        if (serviceId && templateId && publicKey) {
          const emailjs = await import('@emailjs/browser');
          await emailjs.send(
            serviceId,
            templateId,
            {
              to_email: data.contact?.email || 'kumarkannagi2000@gmail.com',
              from_name: newLead.name,
              name: newLead.name,
              from_email: newLead.email,
              email: newLead.email,
              subject: newLead.subject || 'Portfolio Inquiry',
              message: newLead.message
            },
            publicKey
          );
        }
      } catch (_e) {
        // Email failure is non-critical — lead is already saved to DB
      }

      setContactSuccess(true);
      setFormData({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      console.error('Contact form submission error:', err);
      setContactError('Could not save your inquiry. Please reach out directly via WhatsApp.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const instagramUrl = (data.contact?.instagram && !data.contact.instagram.includes('muthu.visuals'))
    ? data.contact.instagram
    : 'https://www.instagram.com/surreal7mmlens?stkn=ajA0M3YyYXpnbHRl';

  const profilePhoto = (data.about?.profilePhoto && !data.about.profilePhoto.includes('unsplash.com'))
    ? data.about.profilePhoto
    : '/profile.jpg';

  const waNumber = (data.contact?.phone || '+919943670421').replace(/[^0-9]/g, '');
  const waMsg = encodeURIComponent("Hello Muthu, I'm reaching out from your portfolio website.");

  return (
    <div className="client-portfolio-body">
      {/* Custom Cursor — desktop only */}
      <div className="cursor d-none d-md-block" style={{ left: `${mousePos.x}px`, top: `${mousePos.y}px` }} />
      <div className="cursor-ring d-none d-md-block" style={{ left: `${ringPos.x}px`, top: `${ringPos.y}px` }} />

      {/* ═══ HEADER ═══ */}
      <header className={`client-portfolio-header ${headerScrolled ? 'scrolled' : ''}`}>
        <a href="#hero" className="logo">
          {data.hero?.name || 'Muthukumaran'} <span>{data.hero?.nameAccent || 'Photographer'}</span>
        </a>

        {/* Desktop Nav */}
        <nav className="d-none d-md-flex align-items-center">
          <a href="#hero">Home</a>
          <a href="#gallery">Gallery</a>
          <a href="#about">About</a>
          <a href="#services">Services</a>
          <a href="#testimonials">Reviews</a>
          <a href="/admin" className="btn btn-link text-warning text-uppercase text-decoration-none" style={{ fontSize: '0.72rem', letterSpacing: '0.15em', padding: '0' }}>
            <i className="bi bi-shield-lock-fill me-1" />Admin
          </a>
          <a href="#contact" className="nav-cta">Get In Touch</a>
        </nav>

        {/* Mobile header controls */}
        <div className="d-flex align-items-center gap-2 d-md-none">
          <a href="/admin" className="text-warning text-decoration-none px-2" title="Admin Access" style={{ fontSize: '1.1rem' }}>
            <i className="bi bi-shield-lock-fill" />
          </a>
          <button
            className="btn btn-outline-warning btn-sm border-0 fs-3 p-1 text-warning"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
          >
            <i className={`bi ${mobileMenuOpen ? 'bi-x-lg' : 'bi-list'}`} />
          </button>
        </div>
      </header>

      {/* Mobile Full-screen Menu */}
      {mobileMenuOpen && (
        <div
          className="d-md-none position-fixed top-0 start-0 w-100 vh-100 d-flex flex-column justify-content-center align-items-center"
          style={{ zIndex: 1050, background: 'rgba(10,10,10,0.98)', backdropFilter: 'blur(12px)' }}
        >
          <button
            className="btn btn-close btn-close-white position-absolute top-0 end-0 m-4 fs-4"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close menu"
          />
          <div className="text-center mb-5">
            <span style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 'clamp(1.4rem, 6vw, 1.9rem)', color: '#f5f0eb' }}>
              {data.hero?.name} <span style={{ color: '#c9a96e' }}>{data.hero?.nameAccent}</span>
            </span>
          </div>
          <nav className="d-flex flex-column align-items-center gap-5 text-uppercase" style={{ letterSpacing: '0.22em', fontSize: '0.9rem' }}>
            {['#hero|Home', '#gallery|Gallery', '#about|About', '#services|Services', '#testimonials|Reviews'].map(item => {
              const [href, label] = item.split('|');
              return (
                <a key={href} href={href} className="text-white text-decoration-none" onClick={() => setMobileMenuOpen(false)}>
                  {label}
                </a>
              );
            })}
            <a href="/admin" className="text-warning text-decoration-none" onClick={() => setMobileMenuOpen(false)}>
              <i className="bi bi-shield-lock-fill me-2" />Admin
            </a>
            <a
              href="#contact"
              className="btn btn-warning rounded-0 px-5 py-3 mt-2 text-dark fw-bold"
              style={{ letterSpacing: '0.15em', fontSize: '0.78rem' }}
              onClick={() => setMobileMenuOpen(false)}
            >
              Get In Touch
            </a>
          </nav>
        </div>
      )}

      {/* ═══ HERO ═══ */}
      <section id="hero">
        <div className="hero-bg" />
        <div className="hero-grid">
          {heroGridPhotos.slice(0, 4).map((item, idx) => (
            <div key={`h1_${idx}_${item.id || 'img'}`} className="hero-grid-item">
              <img src={item.url} alt={item.title || 'Portfolio Visual'} />
            </div>
          ))}
          {heroGridPhotos.slice(4, 8).map((item, idx) => (
            <div key={`h2_${idx}_${item.id || 'img'}`} className="hero-grid-item">
              <img src={item.url} alt={item.title || 'Portfolio Visual'} />
            </div>
          ))}
        </div>
        <div className="hero-content">
          <div className="hero-eyebrow">{data.hero?.eyebrow}</div>
          <h1 className="hero-name">
            {data.hero?.name}<br />
            <em>{data.hero?.nameAccent}</em>
          </h1>
          <p className="hero-tagline">{data.hero?.tagline}</p>
          <div className="hero-actions">
            <a href="#gallery" className="btn-primary-gold">{data.hero?.ctaText || 'View Portfolio'}</a>
            <a href="#contact" className="btn-ghost">
              <span>Let's Collaborate</span>
              <i className="bi bi-arrow-right" />
            </a>
          </div>
        </div>
        <div className="hero-scroll">
          <span>Scroll Down</span>
          <div className="scroll-line" />
        </div>
      </section>

      {/* ═══ STATS BAR ═══ */}
      <div className="stats-bar">
        {Array.isArray(data.stats) && data.stats.map((stat, idx) => (
          <div key={idx} className="stat-item">
            <span className="stat-number">{stat.number}</span>
            <span className="stat-label">{stat.label}</span>
          </div>
        ))}
      </div>

      {/* ═══ GALLERY ═══ */}
      <section id="gallery">
        <div className="section-header">
          <div>
            <div className="section-tag">Gallery</div>
            <h2 className="section-title">Selected <em>Visuals</em></h2>
          </div>
          {categories.length > 1 && (
            <div className="gallery-filters">
              {categories.map((cat) => (
                <button
                  key={cat}
                  className={`btn btn-link text-uppercase text-decoration-none py-1 px-2 ${activeFilter === cat ? 'text-white border-bottom border-warning' : 'text-secondary'}`}
                  style={{ fontSize: '0.7rem', letterSpacing: '0.12em' }}
                  onClick={() => setFilter(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>

        {galleryList.length === 0 ? (
          <div className="text-center py-5" style={{ padding: '0 20px 60px', color: '#888' }}>
            <i className="bi bi-images fs-1 d-block mb-3" style={{ color: 'rgba(201,169,110,0.3)' }} />
            <p style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: '1.3rem', color: '#c9a96e' }}>Gallery Coming Soon</p>
            <p style={{ fontSize: '0.85rem' }}>The photographer is curating the perfect collection.</p>
          </div>
        ) : filteredGallery.length === 0 ? (
          <div className="text-center py-5" style={{ padding: '20px 20px 60px', color: '#888', fontSize: '0.9rem' }}>
            No photos in this category.
          </div>
        ) : (
          <div className="gallery-masonry">
            {filteredGallery.map((item, idx) => (
              <div key={item.id || idx} className={`g-item g-item-${(idx % 8) + 1}`}>
                <img src={item.url} alt={item.title || 'Visual'} loading="lazy" />
                <div className="g-overlay">
                  <div className="g-overlay-content">
                    <button
                      onClick={() => openLightbox(idx)}
                      className="g-expand btn rounded-0 text-white"
                      title="Expand View"
                    >
                      <i className="bi bi-arrows-fullscreen" />
                    </button>
                    <div>
                      <div className="g-label">{item.title}</div>
                      <small style={{ fontSize: '0.55rem', color: '#888', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                        {item.category}
                      </small>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ═══ ABOUT ═══ */}
      <section id="about">
        <div className="about-image-wrap">
          <img src={profilePhoto} alt={data.hero?.name || 'Photographer'} />
        </div>
        <div className="about-content">
          <div className="section-tag">{data.about?.eyebrow}</div>
          <h2 className="section-title">{data.about?.title}</h2>
          <p className="about-bio">{data.about?.bio1}</p>
          <p className="about-bio">{data.about?.bio2}</p>

          {Array.isArray(data.about?.details) && data.about.details.length > 0 && (
            <div className="about-details">
              {data.about.details.map((detail, idx) => (
                <div key={idx} className="detail-item">
                  <div className="detail-label">{detail.label}</div>
                  <div className="detail-value">{detail.value}</div>
                </div>
              ))}
            </div>
          )}

          {Array.isArray(data.about?.skills) && data.about.skills.length > 0 && (
            <div className="skills-list">
              {data.about.skills.map((skill, idx) => (
                <span key={idx} className="skill-tag">{skill}</span>
              ))}
            </div>
          )}

          <div className="mt-4 pt-3" style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }}>
            <div className="d-flex align-items-center gap-3">
              <span style={{ fontSize: '0.75rem', letterSpacing: '0.15em', textTransform: 'uppercase', fontWeight: '500', color: '#fff' }}>
                Instagram
              </span>
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="d-inline-flex align-items-center justify-content-center text-decoration-none"
                style={{ width: '38px', height: '38px', border: '1px solid rgba(201,169,110,0.5)', color: '#c9a96e', fontSize: '1.1rem', transition: 'all 0.3s ease', backgroundColor: 'rgba(201, 169, 110, 0.08)' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = '#c9a96e';
                  e.currentTarget.style.backgroundColor = '#c9a96e';
                  e.currentTarget.style.color = '#121212';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(201,169,110,0.5)';
                  e.currentTarget.style.backgroundColor = 'rgba(201, 169, 110, 0.08)';
                  e.currentTarget.style.color = '#c9a96e';
                }}
                title="Visit Instagram Page"
                aria-label="Instagram"
              >
                <i className="bi bi-instagram" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ═══ SERVICES ═══ */}
      <section id="services">
        <div className="section-header justify-content-center text-center">
          <div>
            <div className="section-tag justify-content-center">Services</div>
            <h2 className="section-title">What I <em>Offer</em></h2>
          </div>
        </div>
        <div className="services-grid">
          {Array.isArray(data.services) && data.services.map((service, idx) => (
            <div key={idx} className="service-card">
              <div className="service-num">{service.num || `0${idx + 1}`}</div>
              <i className={`bi ${service.icon || 'bi-camera'} service-icon`} />
              <h3 className="service-title">{service.title}</h3>
              <p className="service-desc">{service.desc}</p>
              <div className="service-price">{service.price}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ═══ TESTIMONIALS / CLIENT REVIEWS ═══ */}
      <section id="testimonials">
        <div className="section-header">
          <div>
            <div className="section-tag">Testimonials</div>
            <h2 className="section-title">Client <em>Reviews</em></h2>
          </div>
        </div>

        {Array.isArray(data.testimonials) && data.testimonials.length > 0 ? (
          <div className="testimonials-scroll-wrapper">
            <div className="testimonials-grid">
              {data.testimonials.map((test, idx) => (
                <div key={test.id || idx} className="testimonial-card">
                  <div className="stars">
                    {Array.from({ length: Math.min(test.rating || 5, 5) }).map((_, i) => (
                      <i key={i} className="bi bi-star-fill" />
                    ))}
                    {Array.from({ length: Math.max(0, 5 - (test.rating || 5)) }).map((_, i) => (
                      <i key={`e${i}`} className="bi bi-star" style={{ opacity: 0.3 }} />
                    ))}
                  </div>
                  <span className="quote-mark">"</span>
                  <p className="testimonial-text">{test.text}</p>
                  <div className="testimonial-author">
                    <img
                      src={test.img || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=150&auto=format&fit=crop'}
                      alt={test.author || 'Client'}
                      onError={(e) => { e.target.style.display = 'none'; }}
                    />
                    <div>
                      <div className="author-name">{test.author}</div>
                      <div className="author-role">{test.role}</div>
                      {test.date && (
                        <div className="testimonial-date">{formatDate(test.date)}</div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="text-center py-5" style={{ color: '#888', fontSize: '0.9rem' }}>
            <i className="bi bi-chat-heart fs-1 d-block mb-3" style={{ color: 'rgba(201,169,110,0.3)' }} />
            Client reviews coming soon.
          </div>
        )}
      </section>

      {/* ═══ CONTACT ═══ */}
      <section id="contact">
        <div className="contact-info">
          <div className="section-tag">Contact</div>
          <h2 className="section-title">Let's Create <em>Together</em></h2>
          <p className="contact-tagline">
            Have a project in mind, want to inquire about wedding bookings, or buy fine-art prints? Reach out using the form or direct channels.
          </p>
          <div className="contact-details">
            <div className="contact-detail">
              <div className="contact-detail-icon"><i className="bi bi-envelope" /></div>
              <div>
                <div className="contact-detail-label">Email Me</div>
                <a
                  href={`mailto:${data.contact?.email || 'kumarkannagi2000@gmail.com'}`}
                  className="contact-detail-value text-decoration-none text-light d-inline-flex align-items-center gap-1"
                >
                  {data.contact?.email || 'kumarkannagi2000@gmail.com'}
                  <i className="bi bi-arrow-up-right text-warning" style={{ fontSize: '0.65rem' }} />
                </a>
              </div>
            </div>
            <div className="contact-detail">
              <div className="contact-detail-icon"><i className="bi bi-telephone" /></div>
              <div>
                <div className="contact-detail-label">Call / WhatsApp</div>
                <div className="contact-detail-value mb-2">{data.contact?.phone || '+91 9943670421'}</div>
                <div className="d-flex gap-2 flex-wrap">
                  <a
                    href={`https://wa.me/${waNumber}?text=${waMsg}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline-warning btn-sm rounded-0 px-2 py-1 small d-inline-flex align-items-center gap-1"
                    style={{ fontSize: '0.72rem', letterSpacing: '0.05em' }}
                  >
                    <i className="bi bi-whatsapp" /> Chat on WhatsApp
                  </a>
                  <a
                    href={`tel:${(data.contact?.phone || '+919943670421').replace(/[^0-9+]/g, '')}`}
                    className="btn btn-outline-light btn-sm rounded-0 px-2 py-1 small d-inline-flex align-items-center gap-1"
                    style={{ fontSize: '0.72rem', letterSpacing: '0.05em' }}
                  >
                    <i className="bi bi-telephone-fill" /> Call
                  </a>
                </div>
              </div>
            </div>
            <div className="contact-detail">
              <div className="contact-detail-icon"><i className="bi bi-geo-alt" /></div>
              <div>
                <div className="contact-detail-label">Studio Address</div>
                <a
                  href={`https://maps.google.com/?q=${encodeURIComponent(data.contact?.address || 'Perambur, Chennai 600011')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="contact-detail-value text-decoration-none text-light d-inline-flex align-items-center gap-1"
                >
                  {data.contact?.address || 'No 40 Manavalan street, Chennai 600011'}
                  <i className="bi bi-box-arrow-up-right text-warning" style={{ fontSize: '0.65rem' }} />
                </a>
              </div>
            </div>
          </div>
        </div>

        <form className="contact-form" onSubmit={handleContactSubmit}>
          {contactError && (
            <div className="alert alert-danger bg-danger-subtle border-0 text-danger rounded-0 p-3 small">
              <i className="bi bi-exclamation-triangle-fill me-2" />
              {contactError}
            </div>
          )}

          {contactSuccess ? (
            <div className="p-4 border border-warning text-center" style={{ backgroundColor: 'rgba(201, 169, 110, 0.08)' }}>
              <i className="bi bi-check-circle-fill text-warning fs-1 mb-3 d-block" />
              <h4 style={{ fontFamily: "'Cormorant Garamond', serif", color: '#c9a96e' }} className="mb-2">
                Inquiry Received!
              </h4>
              <p className="mb-4" style={{ color: '#cccccc', fontSize: '0.9rem', lineHeight: '1.7' }}>
                Your message is saved to Muthu's studio ledger. Expect a reply within 24–48 hours.
              </p>
              <div className="d-flex justify-content-center gap-3 flex-wrap">
                <a
                  href={`https://wa.me/${waNumber}?text=${waMsg}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-warning rounded-0 px-4 py-2 small text-uppercase text-dark fw-bold d-inline-flex align-items-center gap-2"
                  style={{ letterSpacing: '0.1em' }}
                >
                  <i className="bi bi-whatsapp fs-5" /> WhatsApp Muthu
                </a>
                <button
                  type="button"
                  className="btn btn-outline-light rounded-0 px-4 py-2 small text-uppercase"
                  style={{ letterSpacing: '0.15em', fontSize: '0.72rem' }}
                  onClick={() => setContactSuccess(false)}
                >
                  Send Another
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="form-row">
                <div className="form-group">
                  <input
                    type="text"
                    placeholder="Your Name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <input
                    type="email"
                    placeholder="Your Email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="form-group">
                <input
                  type="text"
                  placeholder="Subject (e.g. Wedding, Portrait, Commercial)"
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                />
              </div>
              <div className="form-group">
                <textarea
                  placeholder="Tell me about your project, dates, or vision..."
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  required
                />
              </div>
              <div className="d-flex gap-3 align-items-center flex-wrap">
                <button
                  type="submit"
                  className="form-submit btn"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true" />
                      Sending...
                    </>
                  ) : 'Send Message'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline-warning rounded-0 py-3 px-3 d-inline-flex align-items-center gap-2 text-uppercase fw-bold"
                  style={{ letterSpacing: '0.12em', fontSize: '0.75rem' }}
                  onClick={() => window.open(`https://wa.me/${waNumber}?text=${waMsg}`, '_blank')}
                >
                  <i className="bi bi-whatsapp fs-5 text-success" /> Quick WhatsApp
                </button>
              </div>
            </>
          )}
        </form>
      </section>

      {/* ═══ FOOTER ═══ */}
      <footer>
        <div className="footer-logo">
          {data.hero?.name} <span>{data.hero?.nameAccent}</span>
        </div>
        <div className="footer-copy">
          &copy; {new Date().getFullYear()} {data.hero?.name || 'Muthukumaran'}. All rights reserved.
        </div>
        <div className="footer-socials">
          <a href={instagramUrl} target="_blank" rel="noopener noreferrer" title="Instagram" aria-label="Instagram">
            <i className="bi bi-instagram" />
          </a>
          <a href={data.contact?.facebook || '#'} target="_blank" rel="noopener noreferrer" title="Facebook" aria-label="Facebook">
            <i className="bi bi-facebook" />
          </a>
          <a href={`https://wa.me/${waNumber}`} target="_blank" rel="noopener noreferrer" title="WhatsApp" aria-label="WhatsApp">
            <i className="bi bi-whatsapp" />
          </a>
        </div>
      </footer>

      {/* ═══ LIGHTBOX ═══ */}
      {lightbox && (
        <div
          className="modal fade show d-block"
          style={{ background: 'rgba(0,0,0,0.96)', zIndex: 1200 }}
          onClick={() => setLightbox(null)}
        >
          <div className="modal-dialog modal-dialog-centered modal-xl position-relative">
            <div className="modal-content bg-transparent border-0 position-relative p-2" onClick={(e) => e.stopPropagation()}>
              <button
                className="btn btn-close btn-close-white position-absolute top-0 end-0 m-3"
                style={{ zIndex: 1300 }}
                onClick={() => setLightbox(null)}
                aria-label="Close Lightbox"
              />

              <div className="text-center position-relative">
                <img
                  src={lightbox.url}
                  className="img-fluid mx-auto"
                  alt={lightbox.title || 'Visual'}
                  style={{ maxHeight: '80vh', objectFit: 'contain' }}
                />

                {filteredGallery.length > 1 && (
                  <>
                    <button
                      className="btn position-absolute top-50 start-0 translate-middle-y text-white fs-2 px-3 border-0"
                      onClick={prevLightbox}
                      style={{ background: 'rgba(0,0,0,0.5)', zIndex: 1250 }}
                      aria-label="Previous image"
                    >
                      <i className="bi bi-chevron-left" />
                    </button>
                    <button
                      className="btn position-absolute top-50 end-0 translate-middle-y text-white fs-2 px-3 border-0"
                      onClick={nextLightbox}
                      style={{ background: 'rgba(0,0,0,0.5)', zIndex: 1250 }}
                      aria-label="Next image"
                    >
                      <i className="bi bi-chevron-right" />
                    </button>
                  </>
                )}
              </div>

              <div className="text-center mt-3">
                <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: '1.2rem', color: '#c9a96e' }}>
                  {lightbox.title}
                </div>
                <small style={{ color: '#888', textTransform: 'uppercase', letterSpacing: '0.15em', fontSize: '0.65rem' }}>
                  {lightbox.category} &bull; {lightboxIndex + 1} / {filteredGallery.length}
                </small>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
