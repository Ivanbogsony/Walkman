#define MINIAUDIO_IMPLEMENTATION
#include "miniaudio.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#ifdef _WIN32
#include <conio.h>
#include <shellapi.h>
static char* utf(WCHAR *s){int l=WideCharToMultiByte(CP_UTF8,0,s,-1,0,0,NULL,NULL);char *t=malloc(l);WideCharToMultiByte(CP_UTF8,0,s,-1,t,l,NULL,NULL);return t;}
static WCHAR* wide(char *s){WCHAR*t=calloc(strlen(s)+1,sizeof(WCHAR));MultiByteToWideChar(CP_UTF8,0,s,-1,t,strlen(s)+1);return t;}
int key(){Sleep(65);return _kbhit()?_getch():0;}
#else
#include <dirent.h>
#include <termios.h>
#include <unistd.h>
#include <signal.h>
static struct termios saved;
static volatile sig_atomic_t quit;
void stop(int sig){quit=1;}
int key(){char c=0;usleep(65000);if(quit)return 'q';return read(0,&c,1)>0?c:0;}
#endif
char **tracks;
int count;
void add(char*p){
 char*e=strrchr(p,'.'); if(!e||(strcasecmp(e,".mp3")&&strcasecmp(e,".wav")&&strcasecmp(e,".flac")))return;
 tracks=realloc(tracks,(count+1)*sizeof(char*));tracks[count++]=strdup(p);
}
void scan(char *p){
#ifdef _WIN32
 WCHAR*w=wide(p);DWORD a=GetFileAttributesW(w);free(w);if(a==INVALID_FILE_ATTRIBUTES)return;
 if(!(a&FILE_ATTRIBUTE_DIRECTORY)){add(p);return;}
 char*mask=malloc(strlen(p)+4);sprintf(mask,"%s\\*",p);w=wide(mask);
 WIN32_FIND_DATAW f;HANDLE h=FindFirstFileW(w,&f);free(w);free(mask);if(h==INVALID_HANDLE_VALUE)return;
 do{if(f.dwFileAttributes&FILE_ATTRIBUTE_DIRECTORY)continue;char*n=utf(f.cFileName);
 char*t=malloc(strlen(p)+strlen(n)+2);sprintf(t,"%s\\%s",p,n);add(t);free(n);free(t);}while(FindNextFileW(h,&f));FindClose(h);
#else
 DIR*d=opendir(p);if(!d){add(p);return;}struct dirent*f;
 while((f=readdir(d))){char*t=malloc(strlen(p)+strlen(f->d_name)+2);sprintf(t,"%s/%s",p,f->d_name);add(t);free(t);}closedir(d);
#endif
}
int main(int argc,char**argv){
#ifdef _WIN32
 SetConsoleOutputCP(65001);WCHAR**args=CommandLineToArgvW(GetCommandLineW(),&argc);argv=calloc(argc,sizeof(char*));for(int i=0;i<argc;i++)argv[i]=utf(args[i]);
#endif
 if(argc==1)scan(".");else for(int i=1;i<argc;i++)scan(argv[i]);
 if(!count){puts("Walkman CLI  |  Drop MP3, WAV, FLAC files or a folder onto the executable.\nUsage: walkman-cli <folder> [file ...]");
#ifdef _WIN32
 _getch();
#endif
 return 1;}
 ma_engine engine;if(ma_engine_init(NULL,&engine)!=MA_SUCCESS){puts("Audio device unavailable");return 2;}
#ifndef _WIN32
 int tty=isatty(0);if(tty){tcgetattr(0,&saved);struct termios t=saved;t.c_lflag&=~(ECHO|ICANON);t.c_cc[VMIN]=0;t.c_cc[VTIME]=0;tcsetattr(0,TCSANOW,&t);}signal(SIGINT,stop);signal(SIGTERM,stop);
#endif
 puts("WALKMAN   /   STEREO 01\nSpace pause   N/P next/back   A/D seek   +/- volume   R repeat   Q quit");
 int i=0,v=70,r=0;
 while(i>=0&&i<count){
 ma_sound s;
#ifdef _WIN32
 WCHAR*w=wide(tracks[i]);ma_result err=ma_sound_init_from_file_w(&engine,w,MA_SOUND_FLAG_STREAM,0,0,&s);free(w);
#else
 ma_result err=ma_sound_init_from_file(&engine,tracks[i],MA_SOUND_FLAG_STREAM,0,0,&s);
#endif
 if(err){printf("\nCannot decode %s\n",tracks[i++]);continue;}
 printf("\n%02d/%02d   %s\n",i+1,count,tracks[i]);ma_sound_set_volume(&s,v/100.f);ma_sound_start(&s);float len=0,pos=0;ma_sound_get_length_in_seconds(&s,&len);int paused=0;
 for(;;){ma_sound_get_cursor_in_seconds(&s,&pos);printf("\r%s [",paused?"HOLD":"PLAY");for(int j=0;j<24;j++)putchar(len&&pos*24>len*j?'=':'-');
 printf("] %02d:%02d / %02d:%02d  VOL %3d  %s  ",(int)pos/60,(int)pos%60,(int)len/60,(int)len%60,v,r?"REP":"   ");fflush(stdout);
 int k=key();if(k>='A'&&k<='Z')k+=32;
 if(k=='q'){i=-1;break;}if(k=='n'||k=='p'){i=(i+count+(k=='n'?1:-1))%count;break;}
 if(k=='r')r=!r;
 if(k==' '){if((paused=!paused))ma_sound_stop(&s);else ma_sound_start(&s);}
 if(k=='+'&&v<100)v+=5;if(k=='-'&&v>0)v-=5;ma_sound_set_volume(&s,v/100.f);
 if(k=='a'||k=='d'){float to=pos+(k=='a'?-5:5);if(to>=len&&len>0){i++;break;}ma_uint32 rate;ma_sound_get_data_format(&s,NULL,NULL,&rate,NULL,0);ma_sound_seek_to_pcm_frame(&s,(ma_uint64)(to<0?0:to*rate));}
 if(ma_sound_at_end(&s)){if(!r)i++;break;}
 }ma_sound_uninit(&s);}
#ifndef _WIN32
 if(tty)tcsetattr(0,TCSANOW,&saved);
#endif
 ma_engine_uninit(&engine);puts("");return 0;
}
