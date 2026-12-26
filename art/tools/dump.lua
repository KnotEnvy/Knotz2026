local job = json.decode(io.open(app.params.job, "r"):read("a"))
local SPECIAL = { glow = true, waterline = true, seabed = true, depth = true, height = true, chart = true }

local function raw(path, image)
  local file = assert(io.open(path, "wb"))
  file:write(image.bytes)
  file:close()
end

local function each(layers, visit)
  for _, layer in ipairs(layers) do
    visit(layer)
    if layer.isGroup then each(layer.layers, visit) end
  end
end

local function dump(source, index)
  local sprite = app.open(source.path)
  if not sprite then error("cannot open " .. source.path) end
  if sprite.colorMode ~= ColorMode.RGB then error(source.path .. " is not in RGB mode") end
  local info = { name = source.name, w = sprite.width, h = sprite.height, tags = {}, durations = {}, layers = {} }
  for i, frame in ipairs(sprite.frames) do info.durations[i] = math.floor(frame.duration * 1000 + 0.5) end
  for _, tag in ipairs(sprite.tags) do
    info.tags[#info.tags + 1] = { name = tag.name, from = tag.fromFrame.frameNumber - 1, to = tag.toFrame.frameNumber - 1, dir = tag.aniDir }
  end
  info.sliced = #sprite.slices > 0
  local special = {}
  if source.only then
    local found = false
    each(sprite.layers, function(layer)
      if not layer.isGroup then layer.isVisible = layer.name == source.only; found = found or layer.isVisible end
    end)
    if not found then error(source.path .. " has no layer " .. source.only) end
  end
  if not source.only then each(sprite.layers, function(layer)
    if SPECIAL[layer.name] then special[layer.name] = layer end
  end)
  each(sprite.layers, function(layer)
    if SPECIAL[layer.name] or layer.name:sub(1, 1) == "_" then layer.isVisible = false end
  end) end
  for i = 1, #sprite.frames do
    local image = Image(sprite.width, sprite.height, ColorMode.RGB)
    image:drawSprite(sprite, i)
    raw(string.format("%s/%d-color-%d.raw", job.out, index, i - 1), image)
  end
  each(sprite.layers, function(layer) if not layer.isGroup then layer.isVisible = false end end)
  for name, layer in pairs(special) do
    info.layers[#info.layers + 1] = name
    layer.isVisible = true
    each(sprite.layers, function(l) if l.isGroup and l ~= layer then l.isVisible = true end end)
    for i = 1, #sprite.frames do
      local image = Image(sprite.width, sprite.height, ColorMode.RGB)
      image:drawSprite(sprite, i)
      raw(string.format("%s/%d-%s-%d.raw", job.out, index, name, i - 1), image)
    end
    layer.isVisible = false
  end
  sprite:close()
  return info
end

local result = {}
for i, source in ipairs(job.sources) do
  local ok, info = pcall(dump, source, i - 1)
  result[i] = ok and info or { name = source.name, error = tostring(info) }
end
local file = assert(io.open(job.out .. "/result.json", "w"))
file:write(json.encode(result))
file:close()
