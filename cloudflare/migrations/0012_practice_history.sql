-- Serie e inicio normalizado para paginar por fecha incluso si el envío llegó tarde.
CREATE INDEX IF NOT EXISTS practice_series_time ON use_records(room,profile,kind,json_extract(body,'$.game'),json_extract(body,'$.trail'),json_extract(body,'$.mode'),IFNULL(json_extract(body,'$.level'),0),strftime('%Y-%m-%dT%H:%M:%fZ',json_extract(body,'$.startedAt')) DESC,seq DESC);
CREATE INDEX IF NOT EXISTS use_kind_seq ON use_records(room,kind,seq);
