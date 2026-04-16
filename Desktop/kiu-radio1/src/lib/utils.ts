export const getAvatarUrl = (uid: string, gender?: string, photoURL?: string) => {
  if (photoURL) return photoURL;
  
  const seed = `${gender || 'Other'}_${uid}`;
  // Using avataaars with gender-specific top options
  let params = '';
  if (gender === 'Female') {
    params = '&top=longHair,hijab,turban,bob,curvy';
  } else if (gender === 'Male') {
    params = '&top=shortHair,hat,turban,frizzle,shaggy';
  }
  
  return `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}${params}`;
};
