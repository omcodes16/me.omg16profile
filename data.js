/* ==========================================================================
   Om Giri Goswami — Single Portfolio Data Store (data.js)
   - All content lives here so updating text, links, or images is effortless.
   - Images load from /images/ (profile.jpg, weathergpt.jpg, jec-resolve.jpg,
     eco.jpg, robot.jpg, rentz.jpg). Replace demo cards with real screenshots.
   - Any empty link string ("") automatically hides its button.
   - Paste your real Web3Forms key into profile.web3formsAccessKey to enable
     direct email delivery from the contact form.
   - No CGPA anywhere. Do not invent facts or links.
   ========================================================================== */

window.PORTFOLIO_DATA = {
    profile: {
        name: 'Om Giri Goswami',
        degree: 'B.Tech CSE',
        college: 'Jabalpur Engineering College',
        collegeShort: 'JEC Jabalpur',
        graduation: '2029',
        hello: "hello, I'm Om!",
        headline: [
            { text: 'Building', color: '' },
            { text: 'web apps', color: 'yellow' },
            { text: '&', color: '' },
            { text: 'robots', color: 'orange' },
            { text: 'for real problems.', color: '' },
        ],
        intro: 'B.Tech CSE student at JEC Jabalpur, building web apps, AI tools and robots.',
        storyPlaceholder: '[my story]',
        photo: './images/profile.jpg',
        resume: './OmGiri_CV.pdf',
        github: 'https://github.com/omcodes16',
        linkedin: 'https://linkedin.com/in/omgirigoswami',
        email: 'omg68649@gmail.com',
        web3formsAccessKey: '', // Add your real Web3Forms access key here
        musicUrl: '', // Optional: paste your own MP3 path (e.g. './audio/vibe.mp3') to replace the built-in lo-fi beat
        musicLabel: 'Lo-Fi Tape',
        stickers: ['B.Tech CSE', 'Best in Open Innovation'],
    },

    projects: [
        {
            id: 'weathergpt',
            number: '01',
            title: 'WeatherGPT',
            category: 'web',
            badge: 'SIH 2026',
            cardColor: 'card-yellow',
            image: './images/weathergpt.jpg',
            imageAlt: 'WeatherGPT demo preview card',
            shortSummary: 'AI weather forecasting web app for SIH 2026.',
            problem: 'Accessing clear, conversational weather forecasting inside one web tool for Smart India Hackathon 2026.',
            role: 'Team lead',
            tools: ['React', 'Express.js', 'Open-Meteo', 'Groq', 'Render'],
            result: 'Built conversational AI weather forecasting system for SIH 2026.',
            links: {
                live: 'https://weather-gpt-sih-2026-lilac.vercel.app',
                repo: 'https://github.com/omcodes16/weather-gpt-sih-2026',
                proof: '',
            },
        },
        {
            id: 'jec-resolve',
            number: '02',
            title: 'JEC-Resolve',
            category: 'web',
            badge: 'Winner · CodeKumbh 2.0',
            cardColor: 'card-orange',
            image: './images/jec-resolve.jpg',
            imageAlt: 'JEC-Resolve grievance platform screenshot',
            shortSummary: 'Student grievance submit and tracking platform.',
            problem: 'Replacing slow, opaque campus complaint workflows with structured submission and tracking.',
            role: 'Co-led and co-developed (AI-assisted)',
            tools: ['React', 'Node.js', 'Supabase'],
            result: 'Best in Open Innovation, CodeKumbh 2.0.',
            links: {
                live: 'https://omcodes-forcodekumb-hh.vercel.app/',
                repo: 'https://github.com/omcodes16/omcodesFORCODEKUMBHh',
                proof: 'https://www.linkedin.com/posts/om-giri-goswami-7b03a8374_openinnovation-firsthackathon-webdevelopment-activity-7438593608766615552-pN-e?utm_source=share&utm_medium=member_desktop&rcm=ACoAAFybSHQBva5Jjva8Ivu5Jlzv5AxXG4ve4-4',
            },
        },
        {
            id: 'eco-balancer',
            number: '03',
            title: 'Eco Balancer',
            category: 'robotics',
            badge: 'Top 100 · e-Yantra',
            cardColor: 'card-green',
            image: './images/eco.jpg',
            imageAlt: 'Eco Balancer demo preview card',
            shortSummary: 'Inverted pendulum control for e-Yantra, IIT Bombay.',
            problem: 'Stabilizing an inverted pendulum inside simulation for the e-Yantra competition.',
            role: 'Programmer (owned the software)',
            tools: ['Python', 'CoppeliaSim'],
            result: 'e-Yantra Stage 2 (top 100 of 1200).',
            links: {
                live: '',
                repo: '',
                proof: '',
            },
        },
        {
            id: 'rc-robot',
            number: '04',
            title: 'RC Racing Robot',
            category: 'robotics',
            badge: 'Best Innovation · Inertia 2.0',
            cardColor: 'card-white',
            image: './images/robot.jpg',
            imageAlt: 'RC Racing Robot hardware close-up',
            shortSummary: 'Wireless ESP32 racing robot built for Inertia 2.0.',
            problem: 'Building a responsive, controllable racing robot for the Inertia 2.0 competition.',
            role: 'Programmer',
            tools: ['ESP32', 'L298N', 'C/C++'],
            result: 'Best Innovation, Inertia 2.0.',
            links: {
                live: '',
                repo: '',
                proof: '',
            },
        },
        {
            id: 'rentz',
            number: '05',
            title: 'Rentz',
            category: 'web',
            badge: 'Web Prototype',
            cardColor: 'card-yellow',
            image: './images/rentz.jpg',
            imageAlt: 'Rentz demo preview card',
            shortSummary: 'Rental web app built with AI assistance.',
            problem: 'Streamlining rental listings and booking workflows on the web.',
            role: 'Built with AI assistance',
            tools: ['Node.js', 'Supabase', 'Render'],
            result: 'Working rental web app prototype.',
            links: {
                live: '',
                repo: '',
                proof: '',
            },
        },
    ],

    semesters: [
        { sem: 'Sem 1', status: 'completed', label: 'Done', promptTitle: 'Highlight', note: '[add highlight]' },
        { sem: 'Sem 2', status: 'completed', label: 'Done', promptTitle: 'Highlight', note: '[add highlight]' },
        { sem: 'Sem 3', status: 'current', label: 'You are here', promptTitle: 'Highlight', note: '[add highlight]' },
        { sem: 'Sem 4', status: 'next', label: 'Starting next', promptTitle: 'Goal', note: '[add goal]' },
        { sem: 'Sem 5', status: 'future', label: 'Planned', promptTitle: 'Goal', note: '[add goal]' },
        { sem: 'Sem 6', status: 'future', label: 'Planned', promptTitle: 'Goal', note: '[add goal]' },
        { sem: 'Sem 7', status: 'future', label: 'Planned', promptTitle: 'Goal', note: '[add goal]' },
        { sem: 'Sem 8', status: 'future', label: 'Planned', promptTitle: 'Goal', note: '[add goal]' },
    ],

    skills: [
        { group: 'Languages', color: 'card-yellow', items: ['C', 'C++', 'Python', 'JavaScript'] },
        { group: 'Web & APIs', color: 'card-orange', items: ['React', 'Next.js', 'Express.js', 'REST APIs'] },
        { group: 'Tools & Cloud', color: 'card-green', items: ['Git', 'GitHub', 'Vercel', 'Render', 'Supabase'] },
        { group: 'Hardware & Sim', color: 'card-white', items: ['Arduino', 'ESP32', 'Tinkercad', 'Wokwi'] },
    ],

    achievements: [
        { num: '01', title: 'e-Yantra Stage 2', detail: 'Top 100 of 1200 · IIT Bombay', color: 'card-green', link: '' },
        {
            num: '02',
            title: 'CodeKumbh 2.0 Award',
            detail: 'Best in Open Innovation · JEC-Resolve',
            color: 'card-yellow',
            link: 'https://www.linkedin.com/posts/om-giri-goswami-7b03a8374_openinnovation-firsthackathon-webdevelopment-activity-7438593608766615552-pN-e?utm_source=share&utm_medium=member_desktop&rcm=ACoAAFybSHQBva5Jjva8Ivu5Jlzv5AxXG4ve4-4',
        },
        { num: '03', title: 'Techkriti Finalist', detail: 'IIT Kanpur', color: 'card-white', link: '' },
        { num: '04', title: 'Inertia 2.0', detail: 'Best Innovation · RC Racing Robot', color: 'card-orange', link: '' },
        { num: '05', title: 'Innovation Ambassador', detail: 'Jabalpur Engineering College', color: 'card-yellow', link: '' },
    ],

    certificates: [
        { src: './cert-ai-fluency.png', title: 'AI Fluency: Framework & Foundations', meta: 'Anthropic · 2026' },
        { src: './cert-claude-101.png', title: 'Claude 101', meta: 'Anthropic · 2026' },
        { src: './cert-claude-code.png', title: 'Claude Code in Action', meta: 'Anthropic · March 27, 2026' },
        { src: './cert-anthropic-api.png', title: 'Claude with the Anthropic API', meta: 'Anthropic · March 27, 2026' },
    ],

    leadership: [
        { title: 'JLUG', role: 'Technical Team Member', color: 'card-white' },
        { title: 'MATRIX', role: 'PR & Marketing Team Member', color: 'card-yellow' },
        { title: 'IIC', role: "Institution's Innovation Council", color: 'card-green' },
        { title: 'BuildWithAI', role: 'Workshop Volunteer', color: 'card-orange' },
    ],
};
