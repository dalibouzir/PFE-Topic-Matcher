const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');

function createPDF(filename, addContent) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument();
    const stream = fs.createWriteStream(filename);
    
    doc.pipe(stream);
    addContent(doc);
    doc.end();
    
    stream.on('finish', resolve);
    stream.on('error', reject);
  });
}

async function main() {
  const fixturesDir = path.join(__dirname, '..', 'fixtures');
  
  // Create CV PDF
  await createPDF(path.join(fixturesDir, 'sample.pdf'), (doc) => {
    doc.fontSize(20).text('CURRICULUM VITAE', { align: 'center' });
    doc.moveDown();
    doc.fontSize(14).text('John Doe', { align: 'center' });
    doc.fontSize(12).text('Software Engineer', { align: 'center' });
    doc.moveDown();
    
    doc.fontSize(11).text('Email: john.doe@example.com');
    doc.text('Phone: +1-555-0123');
    doc.text('LinkedIn: linkedin.com/in/johndoe');
    doc.text('Portfolio: https://johndoe.dev');
    doc.moveDown();
    
    doc.fontSize(14).text('EXPERIENCE', { underline: true });
    doc.fontSize(11);
    doc.text('Senior Developer at Tech Corp (2020-Present)');
    doc.text('  • Built web applications using React and Node.js', { indent: 20 });
    doc.text('  • Led team of 5 developers', { indent: 20 });
    doc.text('  • Implemented CI/CD pipelines', { indent: 20 });
    doc.moveDown(0.5);
    
    doc.text('Junior Developer at StartupXYZ (2018-2020)');
    doc.text('  • Developed REST APIs with Express.js', { indent: 20 });
    doc.text('  • Worked with MongoDB and PostgreSQL', { indent: 20 });
    doc.moveDown();
    
    doc.fontSize(14).text('SKILLS', { underline: true });
    doc.fontSize(11);
    doc.text('• Languages: JavaScript, TypeScript, Python');
    doc.text('• Frontend: React, Next.js, Vue.js');
    doc.text('• Backend: Node.js, Express, NestJS');
    doc.text('• Cloud: AWS, Docker, Kubernetes');
    doc.text('• Databases: MongoDB, PostgreSQL, Redis');
    doc.moveDown();
    
    doc.fontSize(14).text('EDUCATION', { underline: true });
    doc.fontSize(11);
    doc.text('BS in Computer Science');
    doc.text('University of Technology (2018)');
    doc.text('GPA: 3.8/4.0');
  });
  
  // Create PFE PDF
  await createPDF(path.join(fixturesDir, 'pfe.pdf'), (doc) => {
    doc.fontSize(20).text('PFE PROJECTS BOOK 2024-2025', { align: 'center' });
    doc.fontSize(12).text('Available Internship Projects', { align: 'center' });
    doc.moveDown(2);
    
    // Project 1
    doc.fontSize(16).text('1. Web Application Development Project', { underline: true });
    doc.fontSize(11);
    doc.text('Track: Full-stack Development');
    doc.text('Duration: 4-6 months');
    doc.text('Location: Remote/Hybrid');
    doc.text('Technologies: React, Next.js, Node.js, MongoDB, TypeScript');
    doc.text('Description: Build a modern web application with real-time features');
    doc.text('Requirements: Strong JavaScript knowledge, experience with React');
    doc.text('Contact: apply@techcorp.example.com');
    doc.moveDown(1.5);
    
    // Project 2
    doc.fontSize(16).text('2. Machine Learning Pipeline', { underline: true });
    doc.fontSize(11);
    doc.text('Track: AI/ML');
    doc.text('Duration: 5-6 months');
    doc.text('Location: On-site');
    doc.text('Technologies: Python, TensorFlow, PyTorch, Docker, Kubernetes');
    doc.text('Description: Develop ML models for data prediction and analysis');
    doc.text('Requirements: Python proficiency, ML fundamentals');
    doc.text('Contact: ml-team@ailab.example.com');
    doc.moveDown(1.5);
    
    // Project 3
    doc.fontSize(16).text('3. Mobile Application Development', { underline: true });
    doc.fontSize(11);
    doc.text('Track: Mobile Development');
    doc.text('Duration: 4 months');
    doc.text('Location: Hybrid');
    doc.text('Technologies: React Native, Firebase, Redux');
    doc.text('Description: Create cross-platform mobile app');
    doc.text('Requirements: JavaScript/TypeScript, mobile development interest');
    doc.text('Contact: mobile@startup.example.com');
    doc.moveDown(1.5);
    
    // Project 4
    doc.fontSize(16).text('4. DevOps Infrastructure Project', { underline: true });
    doc.fontSize(11);
    doc.text('Track: DevOps/Infrastructure');
    doc.text('Duration: 4-5 months');
    doc.text('Location: Remote');
    doc.text('Technologies: Docker, Kubernetes, Terraform, AWS/Azure');
    doc.text('Description: Build and maintain CI/CD pipelines and cloud infrastructure');
    doc.text('Requirements: Linux skills, basic cloud knowledge');
    doc.text('Contact: devops@cloudops.example.com');
  });
  
  console.log('✅ Test PDFs created successfully in fixtures/');
  console.log('   - fixtures/sample.pdf (CV)');
  console.log('   - fixtures/pfe.pdf (PFE Projects)');
}

main().catch(console.error);
