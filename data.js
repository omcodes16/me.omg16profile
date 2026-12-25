/* ==========================================================================
   Portfolio Data Store (single source of truth for Projects & Semesters)
   Rules:
   - Drop real project media into /images/ using the exact filenames below.
   - Missing images/videos automatically display a paper "Photo coming soon" card.
   - Leave any link string empty ("") to hide that button automatically.
   - No CGPA anywhere. Only verified facts and links.
   ========================================================================== */

window.PORTFOLIO_DATA = {
    projects: [
        {
            id: 'weathergpt',
            number: '01',
            category: 'AI & WEB APP',
            cardColor: 'card-yellow',
            badge: 'SIH 2026',
            badgeColor: 'badge-orange',
            title: 'WeatherGPT',
            summary: 'Conversational AI weather forecasting system for Smart India Hackathon 2026. I led the team.',
            role: 'I led the team.',
            stack: ['React', 'Express.js', 'Open-Meteo', 'Groq', 'Render'],
            images: [
                { src: '/images/weather-1.jpg', type: 'image', alt: 'WeatherGPT interface screenshot 1', fallback: '' },
                { src: '/images/weather-2.jpg', type: 'image', alt: 'WeatherGPT interface screenshot 2', fallback: '' },
            ],
            links: {
                live: 'https://weather-gpt-sih-2026-lilac.vercel.app',
                repo: 'https://github.com/omcodes16/weather-gpt-sih-2026',
                proof: '',
            },
        },
        {
            id: 'jec-resolve',
            number: '02',
            category: 'WEB PLATFORM',
            cardColor: 'card-orange',
            badge: 'Best in Open Innovation · CodeKumbh 2.0',
            badgeColor: 'badge-white',
            title: 'JEC-Resolve',
            summary: 'Student grievance submit and tracking platform. I co-led and co-developed it with AI assistance. Won Best in Open Innovation, CodeKumbh 2.0.',
            role: 'I co-led and co-developed it with AI assistance.',
            stack: ['React', 'Node.js', 'Supabase'],
            images: [
                { src: '/images/resolve-1.jpg', type: 'image', alt: 'JEC-Resolve platform screenshot', fallback: './jec-resolve-app.png' },
                { src: '/images/resolve-2.jpg', type: 'image', alt: 'CodeKumbh 2.0 winning moment', fallback: './winning-moment.png' },
                { src: '/images/resolve-3.jpg', type: 'image', alt: 'CodeKumbh 2.0 winner certificate', fallback: './certificate.png' },
            ],
            links: {
                live: 'https://omcodes-forcodekumb-hh.vercel.app/',
                repo: 'https://github.com/omcodes16/omcodesFORCODEKUMBHh',
                proof: 'https://www.linkedin.com/posts/om-giri-goswami-7b03a8374_openinnovation-firsthackathon-webdevelopment-activity-7438593608766615552-pN-e?utm_source=share&utm_medium=member_desktop&rcm=ACoAAFybSHQBva5Jjva8Ivu5Jlzv5AxXG4ve4-4',
            },
        },
        {
            id: 'eco-balancer',
            number: '03',
            category: 'e-YANTRA · IIT BOMBAY',
            cardColor: 'card-green',
            badge: 'Stage 2',
            badgeColor: 'badge-yellow',
            title: 'Eco Balancer',
            summary: 'Inverted pendulum control project for e-Yantra, IIT Bombay. I was the programmer and owned the software. Stage 2.',
            role: 'I was the programmer and owned the software.',
            stack: ['Python', 'CoppeliaSim'],
            images: [
                { src: '/images/eco-1.jpg', type: 'image', alt: 'Eco Balancer inverted pendulum simulation', fallback: '' },
                { src: '/images/eco-video.mp4', type: 'video', alt: 'Eco Balancer simulation video', fallback: '' },
            ],
            links: {
                live: '',
                repo: '',
                proof: '',
            },
        },
        {
            id: 'rc-robot',
            number: '04',
            category: 'ROBOTICS',
            cardColor: 'card-white',
            badge: 'Best Innovation · Inertia 2.0',
            badgeColor: 'badge-orange',
            title: 'RC Racing Robot',
            summary: 'ESP32, L298N, C/C++. I programmed it. Best Innovation, Inertia 2.0.',
            role: 'I programmed it.',
            stack: ['ESP32', 'L298N', 'C/C++'],
            images: [
                { src: '/images/robot-1.jpg', type: 'image', alt: 'RC Racing Robot close-up hardware', fallback: './robo-close-up.png' },
                { src: '/images/robot-2.jpg', type: 'image', alt: 'RC Racing Robot chassis build', fallback: './robo-build.png' },
            ],
            links: {
                live: '',
                repo: '',
                proof: '',
            },
        },
        {
            id: 'rentz',
            number: '05',
            category: 'WEB APP',
            cardColor: 'card-yellow',
            badge: 'Built with AI',
            badgeColor: 'badge-green',
            title: 'Rentz',
            summary: 'Rental web app built with AI assistance.',
            role: 'Built with AI assistance.',
            stack: ['Node.js', 'Supabase', 'Render'],
            images: [
                { src: '/images/rentz-1.jpg', type: 'image', alt: 'Rentz rental web app screenshot 1', fallback: '' },
                { src: '/images/rentz-2.jpg', type: 'image', alt: 'Rentz rental web app screenshot 2', fallback: '' },
            ],
            links: {
                live: '',
                repo: '',
                proof: '',
            },
        },
    ],

    semesters: [
        {
            sem: 'Sem 1',
            status: 'completed',
            label: 'Completed',
            promptTitle: 'Highlight',
            note: '[add highlight]',
        },
        {
            sem: 'Sem 2',
            status: 'completed',
            label: 'Completed',
            promptTitle: 'Highlight',
            note: '[add highlight]',
        },
        {
            sem: 'Sem 3',
            status: 'current',
            label: 'You are here, finishing now',
            promptTitle: 'Highlight',
            note: '[add highlight]',
        },
        {
            sem: 'Sem 4',
            status: 'next',
            label: 'Starting next',
            promptTitle: 'Goal',
            note: '[add goal]',
        },
        {
            sem: 'Sem 5',
            status: 'future',
            label: 'Upcoming',
            promptTitle: 'Goal',
            note: '[add goal]',
        },
        {
            sem: 'Sem 6',
            status: 'future',
            label: 'Upcoming',
            promptTitle: 'Goal',
            note: '[add goal]',
        },
        {
            sem: 'Sem 7',
            status: 'future',
            label: 'Upcoming',
            promptTitle: 'Goal',
            note: '[add goal]',
        },
        {
            sem: 'Sem 8',
            status: 'future',
            label: 'Upcoming · 2029',
            promptTitle: 'Goal',
            note: '[add goal]',
        },
    ],
};
