function matchProfessional(user, professionals) {
  const email=String(user.email || '').trim().toLowerCase();
  if (!email) return null;
  const matches=professionals.filter(p=>String(p.email || '').trim().toLowerCase()===email);
  return matches.length===1 ? matches[0] : null;
}
module.exports={matchProfessional};
