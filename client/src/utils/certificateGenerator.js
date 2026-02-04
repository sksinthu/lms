import jsPDF from 'jspdf';

export const generateCertificate = (studentName, courseName, trainerName = "LMS Trainer") => {
    const doc = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4'
    });

    // Dimensions
    const width = doc.internal.pageSize.getWidth();
    const height = doc.internal.pageSize.getHeight();

    // Background Border
    doc.setLineWidth(2);
    doc.setDrawColor(200, 150, 50); // Gold-ish
    doc.rect(10, 10, width - 20, height - 20);

    doc.setLineWidth(1);
    doc.setDrawColor(0, 0, 0);
    doc.rect(15, 15, width - 30, height - 30);

    // Header
    doc.setFont("helvetica", "bold");
    doc.setFontSize(40);
    doc.setTextColor(40, 40, 40);
    doc.text("Certificate of Completion", width / 2, 50, { align: "center" });

    // Subheader
    doc.setFont("helvetica", "normal");
    doc.setFontSize(16);
    doc.setTextColor(100, 100, 100);
    doc.text("This is to certify that", width / 2, 70, { align: "center" });

    // Student Name
    doc.setFont("times", "italic");
    doc.setFontSize(32);
    doc.setTextColor(0, 0, 0);
    doc.text(studentName, width / 2, 90, { align: "center" });

    doc.setLineWidth(0.5);
    doc.line(width / 2 - 60, 92, width / 2 + 60, 92); // Underline

    // Body
    doc.setFont("helvetica", "normal");
    doc.setFontSize(16);
    doc.setTextColor(100, 100, 100);
    doc.text("has successfully completed the course", width / 2, 110, { align: "center" });

    // Course Name
    doc.setFont("helvetica", "bold");
    doc.setFontSize(24);
    doc.setTextColor(0, 50, 150); // Blue
    doc.text(courseName, width / 2, 130, { align: "center" });

    // Date & Trainer
    const date = new Date().toLocaleDateString();

    doc.setFont("helvetica", "normal");
    doc.setFontSize(12);
    doc.setTextColor(50, 50, 50);

    // Date
    doc.text(`Date: ${date}`, 60, 170, { align: "center" });
    doc.line(40, 172, 80, 172);

    // Signature
    doc.text(`Instructor: ${trainerName}`, width - 60, 170, { align: "center" });
    doc.line(width - 80, 172, width - 40, 172);

    // Return Blob instead of saving directly
    return doc.output('blob');
};
