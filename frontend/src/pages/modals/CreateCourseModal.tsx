import React, { useState } from 'react';

type CreateCourseModalProps = {
  isOpen: boolean;
  courseName: string;
  courseDesc: string;
  courseJoinCode: string;
  setCourseName: (val: string) => void;
  setCourseDesc: (val: string) => void;
  setCourseJoinCode: (val: string) => void;
  onClose: () => void;
  onCreate: () => void;
};

const CreateCourseModal: React.FC<CreateCourseModalProps> = ({
  isOpen,
  courseName,
  courseDesc,
  courseJoinCode,
  setCourseName,
  setCourseDesc,
  setCourseJoinCode,
  onClose,
  onCreate,
}) => {
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleCreate = () => {
    if (!courseName.trim() || !courseDesc.trim() || courseJoinCode.trim().length !== 5) {
      setError('All fields are required and join code must be 5 characters.');
      return;
    }
    setError('');
    onCreate();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
      <div className="bg-white w-[600px] max-h-[90vh] rounded-xl shadow-lg flex flex-col overflow-hidden">
        {/* Header */}
        <div className="sticky top-0 bg-white px-8 py-4 border-b z-10">
          <h2 className="text-2xl font-bold text-blue-700">Create a New Course</h2>
        </div>

        {/* Body */}
        <div className="px-8 py-4 overflow-y-auto flex-1">
          <div className="mb-5">
            <label className="block font-medium text-gray-700 mb-1">Course Name</label>
            <input
              type="text"
              value={courseName}
              onChange={(e) => setCourseName(e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Course Name"
            />
          </div>

          <div className="mb-5">
            <label className="block font-medium text-gray-700 mb-1">Course Description</label>
            <textarea
              value={courseDesc}
              onChange={(e) => setCourseDesc(e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Course Description"
              rows={3}
            />
          </div>

          <div className="mb-5">
            <label className="block font-medium text-gray-700 mb-1">Join Code</label>
            <input
              type="text"
              maxLength={5}
              value={courseJoinCode}
              onChange={(e) => setCourseJoinCode(e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="5-digit Join Code"
            />
          </div>

          {error && <p className="text-red-600 text-sm">{error}</p>}
        </div>

        {/* Footer */}
        <div className="px-8 py-4 border-t bg-white flex justify-end space-x-2">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400"
          >
            Cancel
          </button>
          <button
            onClick={handleCreate}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Create
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateCourseModal;
