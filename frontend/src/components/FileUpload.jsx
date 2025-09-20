// src/components/FileUpload.js
import React, { useState } from 'react';
import { useMutation } from '@apollo/client';
import gql from 'graphql-tag';

const UPLOAD_FILE = gql`
  mutation UploadFile($file: Upload!) {
    uploadFile(file: $file) {
      url
      filename
    }
  }
`;

const FileUpload = () => {
  const [file, setFile] = useState(null);
  const [uploadFile, { loading, error }] = useMutation(UPLOAD_FILE);

  const handleFileChange = (event) => {
    setFile(event.target.files[0]);
  };

  const handleUpload = async () => {
    if (!file) return;
    try {
      const { data } = await uploadFile({ variables: { file } });
      console.log('File uploaded successfully:', data.uploadFile);
    } catch (err) {
      console.error('Upload failed:', err);
    }
  };

  return (
    <div>
      <input type="file" onChange={handleFileChange} />
      <button onClick={handleUpload} disabled={loading}>
        {loading ? 'Uploading...' : 'Upload'}
      </button>
      {error && <p>Error uploading file: {error.message}</p>}
    </div>
  );
};

export default FileUpload;
