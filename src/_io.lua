local io = require("io");
local cjson = require("cjson")

local _io = {};
ID = 0;

function _io.call(method, params)
    ID = ID + 1;
    local payload = cjson.encode({
        jsonrpc = "2.0",
        id = ID,
        method = method,
        params = params
    })
    io.stdout:write(payload .. "\n");
    io.stdout:flush();
end

return _io;