import {useState} from 'react';
import {Stack,Typography,Button,Chip,TextField,Box,Alert} from '@mui/material';
import {useSkills} from '../hooks/useSkills';
import {coach,makePrompt} from '../utils/coach';

export function ResumeCoach({result,jd,skills=[]}) {
  const [message,setMessage]=useState('');
  const [preview,setPreview]=useState(false);
  const plan=coach(result,jd,skills);
  const prompt=makePrompt(plan,jd);
  const chatUrl="https://chatgpt.com/?q="+encodeURIComponent(prompt);
  const fits=chatUrl.length<=7500;
  if(plan.score===null) return <Alert severity="info">No recognized terms. Check the job text or review requirements manually.</Alert>;
  if(result.basis?.includes('no detected skills')) return <Alert severity="warning">No readable skills found in this resume. Try a text-based PDF or DOCX.</Alert>;
  async function copy(){
    try {await navigator.clipboard.writeText(prompt); setMessage('Copied. Paste into a new chat and attach your resume.');}
    catch {setPreview(true);setMessage('Select the prompt below and copy it manually.');}
  }
  return <Stack spacing={1.5} sx={{mt:2,minWidth:0}}>
    <Typography variant="h6">Priority-weighted coverage · {plan.score}%</Typography>
    <Typography variant="body2">Estimated from JD wording. Required terms count 3×, other terms 2× and preferred terms 1×. Check these classifications. This is not an interview probability.</Typography>
    <Box>{plan.terms.map(t=><Chip key={t.name} size="small" sx={{mr:.6,mb:.6}} label={t.name+' · '+t.weight+'× '+(t.hit?'matched':'missing')} color={t.hit?'success':'warning'} variant="outlined"/>)}</Box>
    <Typography variant="subtitle1" fontWeight={700}>What to change</Typography>
    {plan.suggestions.map(s=><Typography variant="body2" key={s}>{s}</Typography>)}
    <Typography variant="caption">{fits ? 'Opening ChatGPT shares the job description and suggestions in the URL, which may appear in browser history and send immediately.' : 'This prompt is too long for a link. Copy it first, then paste it into ChatGPT.'} Attach your resume separately.</Typography>
    <Stack direction="row" flexWrap="wrap" gap={1}>
      <Button onClick={()=>setPreview(!preview)}>{preview?'Hide prompt':'Preview prompt'}</Button>
      <Button variant="contained" type="button" onClick={copy}>Copy tailoring prompt</Button>
      <Button variant="outlined" component="a" href={fits ? chatUrl : "https://chatgpt.com/"} target="_blank" rel="noopener noreferrer">{fits ? 'Open ChatGPT with prompt' : 'Open ChatGPT to paste'} ↗</Button>
    </Stack>
    {message && <Alert severity="info">{message}</Alert>}
    {preview && <TextField label="Prompt" multiline maxRows={9} value={prompt} slotProps={{input:{readOnly:true}}}/>}
  </Stack>
}
export default function Coach(props){
  const {data=[]}=useSkills();
  return <ResumeCoach {...props} skills={data}/>;
}
