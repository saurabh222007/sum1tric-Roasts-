
export const fileToGenerativePart = async (file: File): Promise<{ mimeType: string; data: string }> => {
  const base64EncodedDataPromise = new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result.split(',')[1]);
      } else {
        // Handle ArrayBuffer case if necessary, though for images this is less common
        resolve('');
      }
    };
    reader.readAsDataURL(file);
  });

  const data = await base64EncodedDataPromise;
  return {
    mimeType: file.type,
    data
  };
};
