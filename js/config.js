/* Faculty configuration — the ONLY file you edit to personalise the site's identity.
   Leave a value as "" or [] to hide that section. All values below are fictional sample data. */
window.SITE_CONFIG = {
  websiteTitle: "Ananya Nair | Faculty Learning Portal",
  welcomeMessage: "Welcome to my academic learning portal. Explore subject materials, module-wise notes, assignments and useful learning resources.",
  currentAcademicYear: "2026-2027",
  college: { name: "Viswajyothi College of Engineering and Technology", shortName: "VJCET",
             website: "https://vjcet.org/", logo: "assets/college-logo.png" },
  faculty: {
    name: "Ananya Nair", designation: "Assistant Professor", department: "Computer Science and Engineering",
    photo: "assets/faculty-photo.jpg",
    qualifications: ["M.Tech in Computer Science and Engineering", "B.Tech in Computer Science and Engineering"],
    experience: "1 year",
    bio: "I am a Computer Science and Engineering faculty member interested in helping students build strong foundations in software development, data analysis and software quality. I use practical examples, discussions and hands-on activities to support effective learning.",
    expertise: ["Software Engineering", "Software Testing", "Data Mining", "Python Programming", "Database Management"],
    research: ["Machine Learning", "Bioinformatics", "Data Analytics", "Intelligent Software Systems"],
    publications: [],
    achievements: ["Participated in faculty development programmes and academic workshops (illustrative sample only)."],
    email: "ananya.nair@example.com", phone: "+91 90000 12345",
    links: [ { label: "LinkedIn", url: "https://www.linkedin.com/in/sample-faculty-profile" },
             { label: "Google Scholar", url: "https://scholar.google.com/citations?user=SampleFaculty" } ]
  },
  theme: { primary: "#142B4A", accent: "#159A9C" },
  contentRoot: "materials/"   // all content paths must stay inside this folder
};
