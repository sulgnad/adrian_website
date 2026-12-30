// One entry per project. To add photos, put them in the project's folder and list them here.
const set = (folder, numbers) => numbers.map((n) => `images/${folder}/${n}.jpg`);
const poster = 'Moodboard / Poster · Photoshop';
const cover = 'Album / Single cover · Photoshop';
window.PROJECTS = [
  { title: 'Virgil Abloh', software: 'Moodboard / Poster · Photoshop', date: '',
    description: 'Virgil is my biggest influence, so I wanted to create a nice moodboard and poster like designs to reflect my appreciation for his work.',
    images: set('virgil', [1, 2, 3, 4, 5, 7, 8, 6]) },
  { title: 'Childish Gambino', software: 'Album / Single Cover · Photoshop', date: '',
    description: 'This is one of my favorite albums from Childish Gambino, so I wanted to make album art and single covers for it.',
    images: set('atavista', [1, 2, 3, 4, 5]) },
  { title: 'Kendrick Lamar', software: 'Moodboard / Poster · Photoshop', date: '',
    description: 'I was wanting to create some type of moodboard that reflected Kendrick Lamar during his Mr. Morale and The Big Steppers tour. This gave me a lot of great posters and overall aesthetically nice pieces.',
    images: set('morale', [1, 2, 3, 4, 5, 6]) },
  { title: 'Clipse', software: 'Album / Single Cover · Photoshop', date: '',
    description: 'Clipse released their latest album during this time, so I decided to try making single covers and album covers that accurately reflected the themes and aesthetics of the music.',
    images: set('clipse', [1, 2, 3, 4, 5, 6]) },
  { title: 'JPEGMAFIA', software: 'Moodboard / Poster · Photoshop', date: '',
    description: 'For this project I was experimenting with a lot of tools and design ideas. This was just me trying to create some cohesive design scheme that ultimately looked like a good array of posters.',
    images: set('jpegmafia', [1, 2, 3, 4, 5]) },
  { title: 'Steve Lacy', software: 'Album Cover · Photoshop', date: '',
    description: 'Steve Lacy announced his latest project and released a single alongside that, so I tried creating album art that I believed could be the official one.',
    images: set('lacy', [1, 2, 3, 4, 5, 6]) },
  { title: 'Westside Gunn', software: 'Moodboard / Poster · Photoshop', date: '',
    description: 'Another experimentation with design for this artist. This was one of my first solo projects I did, so it was a lot of random ideas and design aesthetics I was trying.',
    images: set('westside', [1, 2, 3, 4, 5]) },
];
