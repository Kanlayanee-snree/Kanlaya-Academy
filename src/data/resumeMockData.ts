export interface ResumeEducation {
  institution: string;
  degree: string;
  period: string;
  details: string[];
}

export interface ResumeExperience {
  role: string;
  organization: string;
  period: string;
  highlights: string[];
}

export interface ResumeProject {
  name: string;
  role: string;
  summary: string;
  tags: string[];
}

export interface ResumeData {
  isMock: boolean;
  mockNotice: string;
  fullName: string;
  nickname: string;
  title: string;
  interests: string[];
  summary: string;
  pdfUrl: string;
  pdfFileName: string;
  contact: {
    email: string;
    location: string;
    github: string;
    linkedin: string;
  };
  education: ResumeEducation[];
  experience: ResumeExperience[];
  projects: ResumeProject[];
  skills: {
    group: string;
    items: string[];
  }[];
  activities: string[];
}

export const RESUME_MOCK_DATA: ResumeData = {
  isMock: true,
  mockNotice: 'Mock Resume Data — ข้อมูลตัวอย่างชั่วคราว (เตรียมรองรับการอัปโหลดไฟล์เรซูเม่จริงผ่าน API ในขั้นถัดไป)',
  fullName: 'Kanlayanee Sangnaree',
  nickname: 'Pang',
  title: 'Software Engineering Student · Thammasat University',
  interests: [
    'Software Development',
    'AI Engineering',
    'Business Analysis',
    'Project Management',
  ],
  summary:
    'Software Engineering undergraduate at Thammasat University passionate about building human-centered web applications, AI-assisted tools, and structured product workflows that bridge engineering and business goals.',
  pdfUrl: '/src/assets/resume/Kanlayanee_Sangnaree_Resume_Mock.pdf',
  pdfFileName: 'Kanlayanee_Sangnaree_Resume_Mock.pdf',
  contact: {
    email: 'kanlayanee.sangnaree@example.com [Mock]',
    location: 'Pathum Thani / Bangkok, Thailand',
    github: 'github.com/pang-kanlayanee [Mock]',
    linkedin: 'linkedin.com/in/kanlayanee-sangnaree [Mock]',
  },
  education: [
    {
      institution: 'Thammasat University',
      degree: 'B.Eng. in Software Engineering',
      period: 'Expected Graduation [Mock]',
      details: [
        'Focus areas: Software Engineering, Web & Mobile Systems, AI Engineering, and Business Analysis.',
        'Academic records & verified transcripts will be linked via the Owner Dashboard.',
      ],
    },
  ],
  experience: [
    {
      role: 'Software Engineering Intern [Mock Summary]',
      organization: 'Stream I.T. Consulting',
      period: 'Internship [Mock Dates]',
      highlights: [
        'Contributed to real-world enterprise & web application development workflows (details pending final owner verification).',
        'Collaborated with cross-functional team members on requirements, implementation, and testing.',
      ],
    },
  ],
  projects: [
    {
      name: 'BCC [Mock Entry]',
      role: 'Developer / Contributor',
      summary: 'Project contribution awaiting owner-approved description, metrics, and repository links.',
      tags: ['Software Engineering', 'Team Project'],
    },
    {
      name: 'IRMS [Mock Entry]',
      role: 'Developer / Contributor',
      summary: 'Project contribution awaiting owner-approved description and architecture highlights.',
      tags: ['Web System', 'Business Logic'],
    },
    {
      name: 'EN66 Reunion & LINE Mini App [Mock Entry]',
      role: 'Frontend / Full-Stack Contributor',
      summary: 'Event web & LINE Mini App experience built for community engagement.',
      tags: ['LINE Mini App', 'Frontend', 'UX'],
    },
    {
      name: 'Kanlaya Academy — Interactive Portfolio RPG',
      role: 'Creator & Engineer',
      summary:
        'An original isometric pixel-art portfolio RPG combining modern resume access, playable room exploration, and continuous learning progression.',
      tags: ['React', 'TypeScript', 'HTML5 Canvas', 'Tailwind CSS'],
    },
  ],
  skills: [
    {
      group: 'Engineering & Frontend',
      items: ['TypeScript', 'React', 'HTML5 Canvas', 'Tailwind CSS', 'Node.js'],
    },
    {
      group: 'AI, Analysis & Management',
      items: ['AI Engineering Exploration', 'Business Analysis', 'Project Management', 'Product Thinking'],
    },
  ],
  activities: [
    'University Software Engineering activities, teamwork, and leadership experiences [Mock placeholder — pending owner entries].',
  ],
};
