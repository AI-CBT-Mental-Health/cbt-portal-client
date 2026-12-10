/**
 * @file Photographs used only on the client dashboard.
 *
 * Every image is from Unsplash, free to use under the Unsplash License
 * (https://unsplash.com/license). Attribution is not required but is kept here
 * so the source of each file can be traced. None of these are reused from the
 * landing page.
 *
 * @typedef {{ src: string, width: number, height: number, credit: string, source: string }} DashboardImage
 */

/** @type {Record<string, DashboardImage>} */
export const dashboardImages = {
  hero: {
    src: '/images/dashboard/hero-evening-corner.webp',
    width: 1920,
    height: 1080,
    credit: 'Mervyn',
    source: 'https://unsplash.com/photos/Wtz6oPKV7J4',
  },
  chat: {
    src: '/images/dashboard/tile-chat-notebook.webp',
    width: 640,
    height: 800,
    credit: 'Jakub Żerdzicki',
    source: 'https://unsplash.com/photos/zVraN8Nnc4c',
  },
  mood: {
    src: '/images/dashboard/tile-mood-journal.webp',
    width: 640,
    height: 800,
    credit: 'Clay Banks',
    source: 'https://unsplash.com/photos/n9AaeihA9HI',
  },
  assessment: {
    src: '/images/dashboard/tile-screening-leaves.webp',
    width: 640,
    height: 800,
    credit: 'Olivia Su Promintr',
    source: 'https://unsplash.com/photos/EAjnThkJTT8',
  },
  exercises: {
    src: '/images/dashboard/tile-exercise-dawn.webp',
    width: 640,
    height: 800,
    credit: 'Yogesh Pedamkar',
    source: 'https://unsplash.com/photos/pm6rsRZh3Y0',
  },
}
