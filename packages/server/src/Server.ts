import { App, TemplatedApp, us_listen_socket_close, HttpRequest, HttpResponse } from 'uWebSockets.js';
import { Tracker, TrackerBehaviour } from './Tracker.js';
import { Unsubscribe } from 'shocked-types';

function compat(handler: (req: HttpRequest, res: HttpResponse) => void) {
  return (res: HttpResponse, req: HttpRequest) => {
    res.onAborted(() => {
      res.aborted = true;
    });

    const wrap = (original: Function) => {
      if (!original) return undefined;
      return function (this: HttpResponse, ...args: any[]) {
        if (res.aborted) return this;
        let result: any;
        this.cork(() => {
          result = original.apply(this, args);
        });
        return result;
      };
    };

    res.writeStatus = wrap(res.writeStatus) as any;
    res.writeHeader = wrap(res.writeHeader) as any;
    res.write = wrap(res.write) as any;
    res.end = wrap(res.end) as any;
    res.tryEnd = wrap(res.tryEnd) as any;
    res.close = wrap(res.close) as any;
    res.upgrade = wrap(res.upgrade) as any;

    handler(req, res);
  }
}

class Server {
  app: TemplatedApp;

  constructor() {
    this.app = App({

    });
  }

  get(path: string, handler: (req: HttpRequest, res: HttpResponse) => void) {
    return this.app.get(path, compat(handler));
  }

  post(path: string, handler: (req: HttpRequest, res: HttpResponse) => void) {
    return this.app.post(path, compat(handler));
  }

  put(path: string, handler: (req: HttpRequest, res: HttpResponse) => void) {
    return this.app.put(path, compat(handler));
  }

  del(path: string, handler: (req: HttpRequest, res: HttpResponse) => void) {
    return this.app.del(path, compat(handler));
  }

  patch(path: string, handler: (req: HttpRequest, res: HttpResponse) => void) {
    return this.app.patch(path, compat(handler));
  }

  head(path: string, handler: (req: HttpRequest, res: HttpResponse) => void) {
    return this.app.head(path, compat(handler));
  }

  options(path: string, handler: (req: HttpRequest, res: HttpResponse) => void) {
    return this.app.options(path, compat(handler));
  }

  any(path: string, handler: (req: HttpRequest, res: HttpResponse) => void) {
    return this.app.any(path, compat(handler));
  }

  track<U, P>(path: string, behaviour: TrackerBehaviour<U, P>) {
    const tracker = new Tracker(behaviour);
    this.app.ws(path, tracker);
    return this;
  }

  async start(port: number): Promise<Unsubscribe> {
    return new Promise((resolve, reject) => {
      this.app.listen(port, (socket) => {
        if (socket) {
          resolve(() => us_listen_socket_close(socket));
        } else {
          reject(new Error(`Could not listen on port ${port}`));
        }
      });
    });
  }
}

export default Server;
