export type Classification={category:string;priority:'LOW'|'MEDIUM'|'HIGH'|'URGENT';department:string;sentiment:string;reason:string};
export async function classify(text:string,categories:string[]=['Water','Electricity','Roads','Hostel','Academic','Sanitation','Others']):Promise<Classification>{
 const t=text.toLowerCase(); let category='Others';
 const rules:[string[],string,string][]=[[['water','thanni','pani','jal'],'Water','Water Board'],[['wire','electric','current','bijli','minnal'],'Electricity','Electrical Department'],[['road','pothole','street','சாலை'],'Roads','Roads Department'],[['hostel','room','mess'],'Hostel','Hostel Administration'],[['exam','mark','college','fee','academic','பாடம்'],'Academic','Academic Department'],[['garbage','waste','sewage','sanitation','clean'],'Sanitation','Sanitation Department']];
 for(const [words,c,d] of rules) if(words.some(w=>t.includes(w))) {category=c; break}
 let priority:'LOW'|'MEDIUM'|'HIGH'|'URGENT'='MEDIUM'; if(/live wire|fire|danger|accident|urgent|அவசரம்|आपात|emergency/.test(t)) priority='URGENT'; else if(/3 days|three days|angry|no water|severe|immediately|தண்ணீர் இல்லை/.test(t)) priority='HIGH'; else if(/minor|small|later|delay/.test(t)) priority='LOW';
 const department=rules.find(r=>r[1]===category)?.[2]||'General Administration';
 const sentiment=/angry|frustrated|danger|urgent|emergency|அவசரம்|गुस्से/.test(t)?'ANGRY':/please|complaint|issue/.test(t)?'NEGATIVE':'NEUTRAL';
 if(process.env.OPENAI_API_KEY||process.env.ANTHROPIC_API_KEY){try{ /* LLM providers can be integrated here; fallback remains deterministic */ }catch{}}
 return {category:categories.includes(category)?category:'Others',priority,department,sentiment,reason:'Keyword and urgency analysis'};
}
