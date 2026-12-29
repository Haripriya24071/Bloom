class Garden {
  constructor(send) {
    this.send = send
    this.jobs = new Map()
    this.state = 'sleep'
    this.result = null
  }
  refresh(){
    const phases = [...this.jobs.values()]
    const next = phases.includes('generate') ? 'generate'
      : phases.includes('prompt') ? 'prompt'
      : phases.length ? 'work'
      : this.result || (this.typing ? 'edit' : 'sleep')
    if(next !== this.state){
      this.state = next
      this.send()
    }
  }
  start(job,type='task'){
    if(this.jobs.has(job))return
    clearTimeout(this.hold)
    this.result=null
    this.jobs.set(job,type==='agent'?'prompt':'work')
    if(type==='agent'){
      clearTimeout(this.anticipation)
      this.anticipation=setTimeout(()=>{
        for(const [key,value] of this.jobs){
          if(value==='prompt')this.jobs.set(key,'work')
        }
        this.refresh()
      },950)
    }
    this.refresh()
  }
  generate(job){
    if(!this.jobs.has(job))this.start(job)
    this.jobs.set(job,'generate')
    this.refresh()
  }
  end(job,ok,known=true){
    if(!this.jobs.delete(job))return
    if(this.jobs.size||!known)return this.refresh()
    this.show(ok?'bloom':'fail',ok?11500:2100)
  }
  show(state,ms){
    clearTimeout(this.hold)
    this.result=state
    this.hold=setTimeout(()=>{this.result=null;this.refresh()},ms)
    this.refresh()
  }
  bloom(){
    if(!this.jobs.size)this.show('bloom',11500)
  }
  edit(){
    clearTimeout(this.typing)
    this.typing=setTimeout(()=>{this.typing=null;this.refresh()},1500)
    this.refresh()
  }
  dispose(){
    clearTimeout(this.hold)
    clearTimeout(this.anticipation)
    clearTimeout(this.typing)
  }
}
module.exports={Garden}
