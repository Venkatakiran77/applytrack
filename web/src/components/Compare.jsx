import {useState} from 'react';
import {useMutation} from '@tanstack/react-query';
import {Alert, Stack, Button, Typography} from '@mui/material';
import {checkResume} from '../api/resumeCheck';
import {coach} from '../utils/coach';
import Coach from './Coach';

export default function Compare({resumes,jd,choose,selected}){
  const [active,setActive]=useState(null);
  const comparison=useMutation({
    mutationFn:async ()=>{
      const rows=[];
      for (const resume of resumes){
        try{
          const result=await checkResume(resume.id,jd);
          const score=result.basis.startsWith('Resume:')?coach(result,jd).score:null;
          rows.push({resume,result,score});
        }catch{ rows.push({resume,score:null}); }
      }
      return rows.sort((a,b)=>(b.score??-1)-(a.score??-1));
    }
  });
  return <Stack spacing={1}>
    <Button type="button" variant="outlined" disabled={comparison.isPending} onClick={()=>comparison.mutate()}>
      {comparison.isPending?'Checking versions…':'Compare my resumes before saving'}
    </Button>
    {comparison.data?.map(row=>
      row.score===null ? <Alert key={row.resume.id} severity="warning">{row.resume.name}: unable to score. Check the JD, upload or connection.</Alert> :
      <Button type="button" key={row.resume.id} variant={selected===row.resume.id?'contained':'text'}
        onClick={()=>{choose(row.resume.id);setActive(row)}}>
        {row.resume.name} · {row.score}% weighted · {selected===row.resume.id?'Selected':'Use this version'}
      </Button>)}
    {comparison.data && !active && <Typography variant="caption">Select a version to see suggestions. Scores measure recognized terms only.</Typography>}
    {active && selected===active.resume.id && <Coach key={selected} result={active.result} jd={jd}/>}
  </Stack>;
}
