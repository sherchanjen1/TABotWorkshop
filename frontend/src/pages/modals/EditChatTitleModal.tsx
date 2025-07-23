import React from 'react';

type Props = {
  isOpen: boolean;
  currentTitle: string;
  sessionId?: number;
  onClose: () => void;
  onSubmit: (newTitle: string) => void;
};

const EditChatTitleModal: React.FC<Props> = ({ isOpen, currentTitle, sessionId, onClose, onSubmit }) => {
  const [title, setTitle] = React.useState(currentTitle);

  React.useEffect(() => {
    setTitle(currentTitle);
  }, [currentTitle]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
      <div className="bg-white p-4 rounded shadow-md w-80">
        <h2 className="text-md font-semibold mb-2">Edit Chat Title</h2>

        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full border px-2 py-1 rounded mb-4"
        />

        <div className="flex justify-end gap-2">
          <button
            onClick={onClose}
            className="text-sm px-3 py-1 bg-gray-200 rounded"
          >
            Cancel
          </button>
          <button
            onClick={() => onSubmit(title.trim())}
            className="text-sm px-3 py-1 bg-blue-600 text-white rounded"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditChatTitleModal;
