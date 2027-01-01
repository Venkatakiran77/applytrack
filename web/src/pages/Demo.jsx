import {useState} from 'react';
import {Box,Button,Container,Paper,Stack,Typography} from '@mui/material';
import {ResumeCoach} from '../components/Coach';

const jd='Required: Java, Spring Boot, PostgreSQL, REST APIs.\nPreferred: Docker and Kafka.';
const versions={'Backend':['java','spring boot','postgresql','rest api','docker'],'Full stack':['java','spring boot','rest api'],'Frontend':['rest api']};
export default function Demo(){
  const [name,select]=useState('Full stack');
  const matchedKeywords=versions[name];
  const missingKeywords=[...versions.Backend,'kafka'].filter(t=>!matchedKeywords.includes(t));
  return <Container maxWidth="md" sx={{py:5}}>
    <Stack spacing={3}>
      <Typography variant="overline">ApplyTrack / Interactive sample · fictional data</Typography>
      <Typography variant="h4">Which resume fits this role?</Typography>
      <Paper sx={{p:3}}>
        <Typography variant="h6">Java Developer · Northstar Labs</Typography>
        <Typography sx={{whiteSpace:'pre-line',my:1}}>{jd}</Typography>
        <Box>{Object.keys(versions).map(k=><Button key={k} sx={{mr:1,mb:1}} variant={name===k?'contained':'outlined'} onClick={()=>select(k)}>{k}</Button>)}</Box>
        <ResumeCoach key={name} result={{matchedKeywords,missingKeywords}} jd={jd} skills={[{name:'Docker'}]}/>
      </Paper>
      <Button href="/login">Sign in to check your own resume</Button>
    </Stack>
  </Container>;
}
