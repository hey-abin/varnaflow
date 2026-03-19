import { storage, db } from '../firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

export const uploadFont = async (file: File, family: string, userId: string) => {
  const format = file.name.split('.').pop() as any;
  const storageRef = ref(storage, `fonts/${Date.now()}_${file.name}`);
  
  const snapshot = await uploadBytes(storageRef, file);
  const url = await getDownloadURL(snapshot.ref);

  const fontData = {
    family,
    url,
    format,
    uploadedBy: userId,
    createdAt: serverTimestamp()
  };

  await addDoc(collection(db, 'fonts'), fontData);
  
  // Inject font into DOM
  const fontFace = new FontFace(family, `url(${url})`);
  await fontFace.load();
  (document as any).fonts.add(fontFace);
  
  return fontData;
};

export const injectFonts = async (fonts: any[]) => {
  for (const font of fonts) {
    const fontFace = new FontFace(font.family, `url(${font.url})`);
    try {
      await fontFace.load();
      (document as any).fonts.add(fontFace);
    } catch (e) {
      console.error(`Failed to load font: ${font.family}`, e);
    }
  }
};
