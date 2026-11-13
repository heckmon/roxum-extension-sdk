local _io = require("_io");

local editor = {};

function editor.gotoLine(lineNumber)
    _io.call("editor.gotoLine", {line = lineNumber});
end

function editor.getText()
    _io.call("editor.getText");
end

function editor.getLineText(lineNumber)
    _io.call("editor.getLineText", {line = lineNumber});
end

return editor;