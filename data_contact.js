// data_contact.js — everything shown on /contact.html. Edit this file, not the page.
// Taken from the old app (contact page + data_general.js): profile text, e-mail, phone and the 20 social links.
// An entry without a link is NOT shown (set showUnset to true to see it greyed out). Delete or add entries freely.
// Images: put them in /assets/contact/ (site root). If one is missing the page falls back to the emoji icon.
// Only http(s):, mailto: and tel: links (or paths starting with /) are accepted by the page.
window.CONTACT = {
  email: 'nouveau.dep@gmail.com',
  phone: '+216 26 021 287',
  photo: '/assets/contact/mejri-ziad.jpg',                       // e.g. '/assets/contact/mejri-ziad.jpg' (put the image there). Empty = initials.
  initials: 'MZ',
  showUnset: false,
  profile: {
    en: {
      name: 'Mejri Ziad',
      title: 'Full-stack Developer & Educator',
      bio: 'Passionate about building multilingual learning platforms and open-source tools. I love turning complex ideas into simple, accessible digital experiences.',
      location: 'Tunis, Tunisia'
    },
    fr: {
      name: 'Mejri Ziad',
      title: 'Développeur Full-stack & Formateur',
      bio: 'Passionné par la création de plateformes d’apprentissage multilingues et d’outils open-source. J’aime transformer des idées complexes en expériences numériques simples et accessibles.',
      location: 'Tunis, Tunisie'
    },
    ar: {
      name: 'ماجري زياد',
      title: 'مطور شامل ومعلم',
      bio: 'شغوف ببناء منصات تعليمية متعددة اللغات وأدوات مفتوحة المصدر. أحب تحويل الأفكار المعقدة إلى تجارب رقمية بسيطة ومتاحة.',
      location: 'تونس العاصمة، تونس'
    }
  },
  // id, icon (emoji), link, name per language. Ported from the old data_general.js (socialMedias).
  socials: [
    { id: 'linkedin', icon: '💼', link: 'https://linkedin.com/in/zied-mejri-6a786835a', image: '/assets/contact/linkedin.png',
      en: { name: 'LinkedIn' }, fr: { name: 'LinkedIn' }, ar: { name: 'لينكد إن' } },
    { id: 'github', icon: '💻', link: 'https://github.com/nadhem000', image: '/assets/contact/github.png',
      en: { name: 'GitHub' }, fr: { name: 'GitHub' }, ar: { name: 'غيت هاب' } },
    { id: 'xtwitter', icon: '𝕏', link: 'https://x.com/MejriZiad1', image: '/assets/contact/x-twitter.png',
      en: { name: 'X (Twitter)' }, fr: { name: 'X (Twitter)' }, ar: { name: 'إكس (تويتر)' } },
    { id: 'facebook', icon: '📘', link: 'https://www.facebook.com/mejri.ziad.1', image: '/assets/contact/facebook.png',
      en: { name: 'Facebook' }, fr: { name: 'Facebook' }, ar: { name: 'فيسبوك' } },
    { id: 'youtube', icon: '▶️', link: 'https://www.youtube.com/@ziedmejri2497', image: '/assets/contact/youtube.png',
      en: { name: 'YouTube' }, fr: { name: 'YouTube' }, ar: { name: 'يوتيوب' } },
    { id: 'instagram', icon: '📷', link: 'https://www.instagram.com/mejriziad/', image: '/assets/contact/instagram.png',
      en: { name: 'Instagram' }, fr: { name: 'Instagram' }, ar: { name: 'انستغرام' } },
    { id: 'tiktok', icon: '🎵', link: 'https://www.tiktok.com/@mejriziad', image: '/assets/contact/tiktok.png',
      en: { name: 'TikTok' }, fr: { name: 'TikTok' }, ar: { name: 'تيك توك' } },
    { id: 'medium', icon: '📝', link: 'https://medium.com/@mejriziad', image: '/assets/contact/medium.png',
      en: { name: 'Medium' }, fr: { name: 'Medium' }, ar: { name: 'ميديوم' } },
    { id: 'whatsapp', icon: '💬', link: 'https://wa.me/21626021287', image: '/assets/contact/whatsapp.png',
      en: { name: 'WhatsApp' }, fr: { name: 'WhatsApp' }, ar: { name: 'واتساب' } },
    { id: 'telegram', icon: '✈️', link: 'https://t.me/MmejriZiad', image: '/assets/contact/telegram.png',
      en: { name: 'Telegram' }, fr: { name: 'Telegram' }, ar: { name: 'تيليغرام' } },
    { id: 'discord', icon: '🎮', link: 'https://discord.gg/hermes052', image: '/assets/contact/discord.png',
      en: { name: 'Discord' }, fr: { name: 'Discord' }, ar: { name: 'ديسكورد' } },
    { id: 'stackoverflow', icon: '📚', link: 'https://stackoverflowteams.com/c/astromed/', image: '/assets/contact/stackoverflow.png',
      en: { name: 'Stack Overflow' }, fr: { name: 'Stack Overflow' }, ar: { name: 'ستاك أوفرفلو' } },
    { id: 'soundcloud', icon: '🎧', link: 'https://soundcloud.com/zied-herm-s-mejri', image: '/assets/contact/soundcloud.png',
      en: { name: 'Soundcloud' }, fr: { name: 'Soundcloud' }, ar: { name: 'سوندكلود' } },
    { id: 'pinterest', icon: '📌', link: 'https://www.pinterest.com/ziedmejri735/', image: '/assets/contact/pinterest.png',
      en: { name: 'Pinterest' }, fr: { name: 'Pinterest' }, ar: { name: 'بنتيرست' } },
    { id: 'tumblr', icon: '🗒️', link: 'https://www.tumblr.com/blog/yeshermes-blog1', image: '/assets/contact/tumblr.png',
      en: { name: 'Tumblr' }, fr: { name: 'Tumblr' }, ar: { name: 'تمبلر' } },
    { id: 'wordpress', icon: '✍️', link: 'https://hermapolis.wordpress.com/', image: '/assets/contact/wordpress.png',
      en: { name: 'Wordpress (hermapolis)' }, fr: { name: 'Wordpress (hermapolis)' }, ar: { name: 'ووردبريس (hermapolis)' } },
    { id: 'wordpress2', icon: '✍️', link: 'https://mejriziad.wordpress.com/', image: '/assets/contact/wordpress.png',
      en: { name: 'Wordpress (mejriziad)' }, fr: { name: 'Wordpress (mejriziad)' }, ar: { name: 'ووردبريس (mejriziad)' } },
    { id: 'ahewar', icon: '📰', link: 'https://www.ahewar.net/m.asp?i=14883', image: '/assets/contact/ahewar.png',
      en: { name: 'Ahewar' }, fr: { name: 'Ahewar' }, ar: { name: 'الحوار المتمدن' } },
    { id: 'wesnoth', icon: '⚔️', link: 'https://forums.wesnoth.org/memberlist.php?mode=viewprofile&u=141214', image: '/assets/contact/wesnoth.png',
      en: { name: 'Wesnoth' }, fr: { name: 'Wesnoth' }, ar: { name: 'ويسنوث' } },
    { id: 'upscrolled', icon: '📱', link: 'https://share.upscrolled.com/en/user/9dfa5ee2-9c86-4f7e-93e4-b16a0ce8489c/', image: '/assets/contact/upscrolled.png',
      en: { name: 'Upscrolled' }, fr: { name: 'Upscrolled' }, ar: { name: 'ابسكرولد' } }
  ]
};
