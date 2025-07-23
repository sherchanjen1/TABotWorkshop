import React from 'react';
import api from '../../api';

type CourseModalProps = {
  isOpen: boolean;
  course: any;
  user: { role: 'professor' | 'student' };
  enrolledStudents: any[];
  onClose: () => void;
  onDelete?: () => void;
  onUpdate?: () => Promise<void>;
  setCourse?: (course: any) => void;
};

const CourseModal: React.FC<CourseModalProps> = ({
  isOpen,
  course,
  user,
  enrolledStudents,
  onClose,
  onDelete,
  onUpdate,
  setCourse,
}) => {
  const isProfessor = user.role === 'professor';

  const [uploadedDocs, setUploadedDocs] = React.useState<any[]>([]);
  const [uploading, setUploading] = React.useState(false);
  const [uploadProgress, setUploadProgress] = React.useState(0);
  const [isDragging, setIsDragging] = React.useState(false);
  const handleDelete = async (docId: number) => {
    const confirmed = window.confirm("Are you sure you want to delete this document?");
    if (!confirmed) return;
  
    try {
      const token = localStorage.getItem("token");
      await api.delete(`/courses/documents/${docId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setUploadedDocs((prev) => prev.filter((doc) => doc.id !== docId));
      alert("Document deleted.");
    } catch (err) {
      console.error("Delete failed:", err);
      alert("Failed to delete document.");
    }
  };
  

  React.useEffect(() => {
    const fetchDocs = async () => {
      if (!course?.id || user.role !== 'professor') return;
      
      try {
        const token = localStorage.getItem("token");
        const res = await api.get(`/courses/${course.id}/documents`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setUploadedDocs(res.data);
      } catch (err) {
        console.error("Failed to fetch uploaded documents:", err);
      }
    };
    fetchDocs();
  }, [course?.id, user.role]);

  const handleUploadFiles = async (files: File[]) => {
    const MAX_SIZE_MB = 50;
    const token = localStorage.getItem("token");
  
    for (const file of files) {
      if (file.size > MAX_SIZE_MB * 1024 * 1024) {
        alert(`${file.name} is too large. Limit is ${MAX_SIZE_MB} MB.`);
        continue;
      }
  
      const formData = new FormData();
      formData.append("file", file);
  
      setUploading(true);
      setUploadProgress(10); // Start with 10%
  
      try {
        const res = await api.post(`/courses/${course.id}/documents`, formData, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
          onUploadProgress: (progressEvent) => {
            if (progressEvent.total) {
              const percent = Math.round((progressEvent.loaded * 70) / progressEvent.total);
              // upload accounts for 70%
              setUploadProgress(10 + percent);
            }
          }
        });
  
        // Simulate remaining 30% for processing
        setUploadProgress(85); // simulate chunking
        await new Promise((resolve) => setTimeout(resolve, 1000));
        setUploadProgress(95); // simulate embedding
        await new Promise((resolve) => setTimeout(resolve, 1000));
        setUploadProgress(100);
  
        setUploadedDocs((prev) => [...prev, res.data]);
      } catch (err: any) {
        alert("Upload failed.");
        console.error(err);
      } finally {
        setTimeout(() => {
          setUploading(false);
          setUploadProgress(0);
        }, 1000);
      }
    }
  };
  

  if (!isOpen || !course) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
      <div className="bg-white w-[600px] max-h-[90vh] rounded-xl shadow-lg flex flex-col overflow-hidden">

        {/* Header */}
        <div className="sticky top-0 bg-white px-8 py-4 border-b z-10">
          <h2 className="text-2xl font-bold text-blue-700">Course Details</h2>
        </div>

        {/* Body */}
        <div className="px-8 py-4 overflow-y-auto flex-1">
          {/* Title */}
          <div className="mb-5">
            <label className="block font-medium text-gray-700 mb-1">Course Title</label>
            {isProfessor ? (
              <input
                type="text"
                value={course.title}
                onChange={(e) => setCourse?.({ ...course, title: e.target.value })}
                className="w-full border border-gray-300 rounded px-3 py-2"
              />
            ) : (
              <p className="mt-1 text-gray-900">{course.title}</p>
            )}
          </div>

          {/* Description */}
          <div className="mb-5">
            <label className="block font-medium text-gray-700 mb-1">Course Description</label>
            {isProfessor ? (
              <textarea
                value={course.description}
                onChange={(e) => setCourse?.({ ...course, description: e.target.value })}
                className="w-full border border-gray-300 rounded px-3 py-2"
                rows={3}
              />
            ) : (
              <p className="mt-1 text-gray-900">{course.description}</p>
            )}
          </div>

          {/* Professor */}
          <div className="mb-5">
            <label className="block font-medium text-gray-700 mb-1">Professor</label>
            <input
              type="text"
              value={course.professor_name || course.professor_email}
              readOnly
              className="w-full border border-gray-300 rounded px-3 py-2 bg-gray-100 text-gray-500"
            />
          </div>

          {/* Join Code */}
          {isProfessor && (
            <div className="mb-5">
              <label className="block font-medium text-gray-700 mb-1">Join Code</label>
              <input
                type="text"
                value={course.code}
                readOnly
                className="w-full border border-gray-300 rounded px-3 py-2 bg-gray-100 text-gray-500"
              />
            </div>
          )}

          {/* Drag-and-Drop File Upload */}
          {isProfessor && (
            <div
              className={`mb-5 p-4 border-2 rounded border-dashed ${isDragging ? 'border-blue-400 bg-blue-50' : 'border-gray-300'}`}
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const droppedFiles = Array.from(e.dataTransfer.files);
                handleUploadFiles(droppedFiles);
              }}
            >
              <label className="block text-sm font-semibold text-gray-700 mb-2">Upload Documents</label>
              <input
                type="file"
                accept=".pdf,.ppt,.pptx"
                multiple
                disabled={uploading}
                onChange={(e) => {
                  handleUploadFiles(Array.from(e.target.files || []));
                  e.target.value = '';  // Clear input to allow re-uploading same file
                }}
                className="w-full border border-gray-300 rounded px-3 py-2 mb-2"
              />
              {uploading && (
                <div className="flex items-center gap-2 text-sm text-gray-600 mt-2">
                  <svg className="animate-spin h-4 w-4 text-blue-500" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                  </svg>
                  Processing document... {uploadProgress}%
                </div>
              )}
            </div>
          )}

          {/* Document List with Delete Option */}
          {uploadedDocs.length > 0 && (
            <div className="mb-5">
              <label className="block text-sm font-semibold text-gray-700 mb-2">Uploaded Documents</label>
              <ul className="text-sm space-y-2">
              {uploadedDocs.map((doc, idx) => (
                <li key={idx} className="flex justify-between items-center">
<a
  href={`http://localhost:8000${doc.url}`}
  target="_blank"
  rel="noopener noreferrer"
  className="underline text-blue-700"
>
  {doc.filename}
</a>

                  <button
                    onClick={() => handleDelete(doc.id)}
                    className="ml-4 text-red-600 hover:underline text-xs"
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>

            </div>
          )}

          {/* Enrolled Students */}
          {isProfessor && course.student_count !== undefined && (
            <div className="mb-5">
              <div className="flex justify-between items-center mb-2">
                <label className="text-sm font-semibold text-gray-700">Enrolled Students</label>
                <span className="text-sm font-semibold text-blue-700">
                  {course.student_count} student{course.student_count !== 1 ? 's' : ''}
                </span>
              </div>
              <div className="border rounded-md max-h-40 overflow-y-auto">
                <table className="min-w-full text-sm text-left text-gray-700">
                  <thead className="bg-gray-100 sticky top-0 z-10">
                    <tr>
                      <th className="px-4 py-2 font-medium">Name</th>
                      <th className="px-4 py-2 font-medium">Email</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {enrolledStudents.map((stu, idx) => (
                      <tr key={idx}>
                        <td className="px-4 py-2">{stu.first_name} {stu.last_name}</td>
                        <td className="px-4 py-2">{stu.email}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-8 py-4 border-t bg-white flex justify-between items-center">
          {isProfessor ? (
            <>
              <button
                onClick={onDelete}
                className="text-red-600 hover:underline text-sm"
              >
                Delete Course
              </button>
              <div className="flex space-x-2">
                <button
                  onClick={onClose}
                  className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={onUpdate}
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                  Save
                </button>
              </div>
            </>
          ) : (
            <div className="w-full flex justify-end">
              <button
                onClick={onClose}
                className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400"
              >
                Close
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CourseModal;
